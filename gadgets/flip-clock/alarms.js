/**
 * Flip-clock alarm engine — scheduled + interval, localStorage persist.
 * Popup shell: P1 Soft Hang card · attention: A2 bob + glow (UI layer).
 */

const STORAGE_KEY = "mys-gadgets.alarms.v1";
const DEFAULT_SOUND = "C:\\Windows\\Media\\Alarm01.wav";

/** @typedef {"scheduled" | "interval"} AlarmKind */
/** @typedef {"once" | "daily" | "weekly"} ScheduleRepeat */

/**
 * @typedef {object} Alarm
 * @property {string} id
 * @property {string} label
 * @property {boolean} enabled
 * @property {AlarmKind} kind
 * @property {string} [time] HH:MM 24h
 * @property {ScheduleRepeat} [repeat]
 * @property {number[]} [weekdays] 0=Sun … 6=Sat
 * @property {number} [everyMinutes]
 * @property {number|null} [nextFireAt]
 * @property {boolean} soundEnabled
 * @property {string|null} soundPath
 * @property {5|10} snoozeMinutes
 * @property {number|null} snoozeUntil
 * @property {number|null} lastFiredAt
 * @property {string|null} lastFiredKey  minute key to avoid double-fire
 * @property {boolean} [paused]
 * @property {number|null} [pausedLeftMs] remaining ms frozen while paused
 */

function uid() {
  return `a_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function coerceMs(v) {
  if (v == null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function minuteKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** @returns {Alarm[]} */
export function loadAlarms() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeAlarm) : [];
  } catch {
    return [];
  }
}

/** @param {Alarm[]} list */
export function saveAlarms(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

/** @param {Partial<Alarm>} a @returns {Alarm} */
function normalizeAlarm(a) {
  const kind = a.kind === "interval" ? "interval" : "scheduled";
  const snoozeMinutes = a.snoozeMinutes === 10 ? 10 : 5;
  /** @type {Alarm} */
  const base = {
    id: a.id || uid(),
    label: (a.label || "Reminder").trim() || "Reminder",
    enabled: a.enabled !== false && a.enabled !== "false",
    kind,
    soundEnabled: a.soundEnabled !== false && a.soundEnabled !== "false",
    soundPath: a.soundPath || DEFAULT_SOUND,
    snoozeMinutes,
    snoozeUntil: coerceMs(a.snoozeUntil),
    lastFiredAt: coerceMs(a.lastFiredAt),
    lastFiredKey: a.lastFiredKey ?? null,
    nextFireAt: coerceMs(a.nextFireAt),
    paused: a.paused === true || a.paused === "true",
    pausedLeftMs: coerceMs(a.pausedLeftMs),
  };
  if (kind === "interval") {
    base.everyMinutes = Math.max(1, Number(a.everyMinutes) || 60);
    if (base.enabled && base.nextFireAt == null) {
      base.nextFireAt = Date.now() + base.everyMinutes * 60_000;
    }
  } else {
    base.time = normalizeTime(a.time) || "09:00";
    base.repeat = a.repeat === "daily" || a.repeat === "weekly" ? a.repeat : "once";
    base.weekdays =
      Array.isArray(a.weekdays) && a.weekdays.length
        ? [...new Set(a.weekdays.map(Number).filter((d) => d >= 0 && d <= 6))].sort()
        : [1, 2, 3, 4, 5];
  }
  return base;
}

function normalizeTime(t) {
  if (typeof t !== "string") return null;
  const m = t.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return `${pad(h)}:${pad(min)}`;
}

/** @param {Partial<Alarm>} partial */
export function createAlarm(partial) {
  return normalizeAlarm({ ...partial, id: uid() });
}

/**
 * @param {Alarm} alarm
 * @param {Date} now
 */
function matchesScheduleDay(alarm, now) {
  if (alarm.repeat === "once" || alarm.repeat === "daily") return true;
  return (alarm.weekdays || []).includes(now.getDay());
}

/**
 * Next due timestamp (ms) for countdown rail / UI.
 * @param {Alarm} alarm
 * @param {Date} [now]
 * @returns {number|null}
 */
export function getAlarmDueAt(alarm, now = new Date()) {
  if (!alarm?.enabled) return null;
  const t = now.getTime();

  if (alarm.paused) {
    const left = coerceMs(alarm.pausedLeftMs);
    if (left == null) return t;
    return t + left; // synthetic due for display while frozen
  }

  const snoozeUntil = coerceMs(alarm.snoozeUntil);
  if (snoozeUntil != null && snoozeUntil > t) {
    return snoozeUntil;
  }

  if (alarm.kind === "interval") {
    let due = coerceMs(alarm.nextFireAt);
    if (due == null) {
      const mins = Math.max(1, Number(alarm.everyMinutes) || 60);
      due = t + mins * 60_000;
    }
    return due;
  }

  const [hh, mm] = (alarm.time || "09:00").split(":").map(Number);
  for (let dayOffset = 0; dayOffset < 8; dayOffset += 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, hh, mm, 0, 0);
    if (d.getTime() <= t) continue;
    if (!matchesScheduleDay(alarm, d)) continue;
    return d.getTime();
  }
  return null;
}

/**
 * @param {Alarm[]} alarms
 * @param {Date} [now]
 * @returns {{ alarm: Alarm, dueAt: number } | null}
 */
export function getNextUpcomingAlarm(alarms, now = new Date()) {
  const list = listUpcomingAlarms(alarms, now, 1);
  return list[0] || null;
}

/**
 * Upcoming enabled alarms sorted by due time.
 * @param {Alarm[]} alarms
 * @param {Date} [now]
 * @param {number} [limit]
 * @returns {{ alarm: Alarm, dueAt: number }[]}
 */
export function listUpcomingAlarms(alarms, now = new Date(), limit = 3) {
  /** @type {{ alarm: Alarm, dueAt: number }[]} */
  const items = [];
  for (const alarm of alarms) {
    const dueAt = getAlarmDueAt(alarm, now);
    if (dueAt == null) continue;
    items.push({ alarm, dueAt });
  }
  items.sort((a, b) => a.dueAt - b.dueAt);
  return items.slice(0, Math.max(1, limit));
}

/**
 * Progress 0–100 through current interval window (or snooze).
 * @param {Alarm} alarm
 * @param {number} dueAt
 * @param {Date} [now]
 */
export function alarmProgressPct(alarm, dueAt, now = new Date()) {
  const t = now.getTime();
  const left = Math.max(0, dueAt - t);
  if (alarm.kind === "interval") {
    const windowMs = Math.max(60_000, (alarm.everyMinutes || 60) * 60_000);
    const elapsed = Math.min(windowMs, windowMs - left);
    return Math.min(100, Math.max(0, (elapsed / windowMs) * 100));
  }
  // scheduled: fill over the last hour before due (visual only)
  const windowMs = 60 * 60_000;
  const elapsed = Math.min(windowMs, windowMs - left);
  return Math.min(100, Math.max(0, (elapsed / windowMs) * 100));
}

/**
 * @param {Alarm} alarm
 * @param {Date} now
 */
function shouldFire(alarm, now) {
  if (!alarm.enabled || alarm.paused) return false;
  const t = now.getTime();

  const snoozeUntil = coerceMs(alarm.snoozeUntil);
  if (snoozeUntil != null) {
    return t >= snoozeUntil;
  }

  if (alarm.kind === "interval") {
    const due = coerceMs(alarm.nextFireAt);
    if (due == null) return false;
    return t >= due;
  }

  // scheduled
  if (!matchesScheduleDay(alarm, now)) return false;
  const [hh, mm] = (alarm.time || "09:00").split(":").map(Number);
  if (now.getHours() !== hh || now.getMinutes() !== mm) return false;
  const key = minuteKey(now);
  if (alarm.lastFiredKey === key) return false;
  return true;
}

/**
 * Apply post-fire bookkeeping before UI shows (not dismiss yet).
 * @param {Alarm} alarm
 * @param {Date} now
 */
export function markFired(alarm, now = new Date()) {
  const next = { ...alarm };
  next.lastFiredAt = now.getTime();
  next.snoozeUntil = null;
  if (next.kind === "scheduled") {
    next.lastFiredKey = minuteKey(now);
  }
  return next;
}

/**
 * @param {Alarm} alarm
 * @param {Date} now
 */
export function applyDismiss(alarm, now = new Date()) {
  const next = { ...alarm };
  next.snoozeUntil = null;
  if (next.kind === "interval") {
    const mins = Math.max(1, next.everyMinutes || 60);
    next.nextFireAt = now.getTime() + mins * 60_000;
    return next;
  }
  if (next.repeat === "once") {
    next.enabled = false;
  }
  return next;
}

/**
 * @param {Alarm} alarm
 * @param {Date} now
 */
export function applySnooze(alarm, now = new Date()) {
  const mins = alarm.snoozeMinutes === 10 ? 10 : 5;
  return {
    ...alarm,
    paused: false,
    pausedLeftMs: null,
    snoozeUntil: now.getTime() + mins * 60_000,
  };
}

/**
 * Freeze countdown until resume.
 * @param {Alarm} alarm
 * @param {Date} [now]
 */
export function applyPause(alarm, now = new Date()) {
  if (alarm.paused) return { ...alarm };
  const due = getAlarmDueAt({ ...alarm, paused: false }, now);
  const left = due != null ? Math.max(0, due - now.getTime()) : 0;
  return {
    ...alarm,
    paused: true,
    pausedLeftMs: left,
    snoozeUntil: null,
  };
}

/**
 * Continue from frozen remaining time.
 * @param {Alarm} alarm
 * @param {Date} [now]
 */
export function applyResume(alarm, now = new Date()) {
  if (!alarm.paused) return { ...alarm };
  const left = coerceMs(alarm.pausedLeftMs) ?? 0;
  return {
    ...alarm,
    paused: false,
    pausedLeftMs: null,
    nextFireAt: now.getTime() + left,
    snoozeUntil: null,
  };
}

export function defaultSoundPath() {
  return DEFAULT_SOUND;
}

/**
 * Create a ticking controller.
 * @param {{
 *   onFire: (alarm: Alarm) => void,
 *   getQueueBusy?: () => boolean,
 * }} hooks
 */
export function createAlarmEngine(hooks) {
  /** @type {Alarm[]} */
  let alarms = loadAlarms();
  let timer = 0;

  function persist() {
    saveAlarms(alarms);
    try {
      window.dispatchEvent(new CustomEvent("mys-alarms-changed"));
    } catch {
      /* ignore */
    }
  }

  function list() {
    return alarms.map((a) => ({ ...a }));
  }

  /** @param {Alarm[]} next */
  function setAll(next) {
    alarms = next.map(normalizeAlarm);
    persist();
    return list();
  }

  /** @param {Partial<Alarm>} partial */
  function add(partial) {
    const a = createAlarm(partial);
    alarms = [...alarms, a];
    persist();
    return a;
  }

  /** @param {string} id @param {Partial<Alarm>} patch */
  function update(id, patch) {
    alarms = alarms.map((a) =>
      a.id === id ? normalizeAlarm({ ...a, ...patch, id }) : a
    );
    persist();
    return alarms.find((a) => a.id === id) || null;
  }

  /** @param {string} id */
  function remove(id) {
    alarms = alarms.filter((a) => a.id !== id);
    persist();
  }

  /** @param {string} id @param {(a: Alarm) => Alarm} fn */
  function mutate(id, fn) {
    alarms = alarms.map((a) => (a.id === id ? normalizeAlarm(fn(a)) : a));
    persist();
    return alarms.find((a) => a.id === id) || null;
  }

  function tick() {
    if (hooks.getQueueBusy?.()) return;
    const now = new Date();
    for (const alarm of alarms) {
      if (!shouldFire(alarm, now)) continue;
      const fired = markFired(alarm, now);
      alarms = alarms.map((a) => (a.id === alarm.id ? fired : a));
      persist();
      hooks.onFire({ ...fired });
      break; // one at a time
    }
  }

  function start() {
    stop();
    tick();
    timer = window.setInterval(tick, 1000);
  }

  function stop() {
    if (timer) window.clearInterval(timer);
    timer = 0;
  }

  return {
    list,
    setAll,
    add,
    update,
    remove,
    mutate,
    applyDismiss: (id) => mutate(id, (a) => applyDismiss(a)),
    applySnooze: (id) => mutate(id, (a) => applySnooze(a)),
    start,
    stop,
    persist,
  };
}
