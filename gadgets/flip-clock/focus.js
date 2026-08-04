/**
 * Focus / task countdown engine — T3 progress rail data.
 * Manual title + duration · localStorage · default 25 minutes.
 */

const STORAGE_KEY = "mys-gadgets.focus.v1";
const DEFAULT_MINUTES = 25;

/**
 * @typedef {object} FocusState
 * @property {string} title
 * @property {number} durationSec
 * @property {number} remainingSec
 * @property {boolean} running
 * @property {number|null} endsAt
 * @property {"idle"|"running"|"paused"|"done"} status
 */

/** @returns {FocusState} */
export function defaultFocus() {
  const durationSec = DEFAULT_MINUTES * 60;
  return {
    title: "Focus",
    durationSec,
    remainingSec: durationSec,
    running: false,
    endsAt: null,
    status: "idle",
  };
}

/** @returns {FocusState} */
export function loadFocus() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultFocus();
    return normalize(JSON.parse(raw));
  } catch {
    return defaultFocus();
  }
}

/** @param {FocusState} state */
export function saveFocus(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
}

/** @param {Partial<FocusState>} raw @returns {FocusState} */
function normalize(raw) {
  const base = defaultFocus();
  const durationSec = Math.max(60, Number(raw.durationSec) || base.durationSec);
  let remainingSec = Number(raw.remainingSec);
  if (!Number.isFinite(remainingSec)) remainingSec = durationSec;
  remainingSec = Math.max(0, Math.min(durationSec, remainingSec));
  const running = Boolean(raw.running);
  const endsAt = raw.endsAt != null && Number.isFinite(Number(raw.endsAt)) ? Number(raw.endsAt) : null;
  let status = raw.status;
  if (!["idle", "running", "paused", "done"].includes(status)) {
    status = running ? "running" : remainingSec <= 0 ? "done" : remainingSec < durationSec ? "paused" : "idle";
  }
  return {
    title: String(raw.title || base.title).trim() || base.title,
    durationSec,
    remainingSec,
    running,
    endsAt,
    status,
  };
}

/**
 * Adaptive countdown for T3 rails / Focus.
 * under 1h → MM:SS · under 24h → H:MM:SS · 24h+ → Nd HH:MM
 */
export function formatRemain(sec) {
  const s = Math.max(0, Math.floor(sec));
  const days = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (days >= 1) {
    return `${days}d ${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  }
  if (h >= 1) {
    return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function progressPct(state) {
  if (!state.durationSec) return 0;
  const done = state.durationSec - state.remainingSec;
  return Math.min(100, Math.max(0, (done / state.durationSec) * 100));
}

export function statusLabel(state) {
  switch (state.status) {
    case "running":
      return "In progress";
    case "paused":
      return "Paused";
    case "done":
      return "Done";
    default:
      return "Ready";
  }
}

/**
 * @param {{ onChange?: (s: FocusState) => void, onComplete?: (s: FocusState) => void }} hooks
 */
export function createFocusEngine(hooks = {}) {
  /** @type {FocusState} */
  let state = loadFocus();
  let timer = 0;

  function emit() {
    saveFocus(state);
    hooks.onChange?.({ ...state });
  }

  function syncFromClock() {
    if (!state.running || state.endsAt == null) return false;
    const left = Math.max(0, Math.ceil((state.endsAt - Date.now()) / 1000));
    if (left !== state.remainingSec) {
      state.remainingSec = left;
    }
    if (left <= 0) {
      state.running = false;
      state.endsAt = null;
      state.remainingSec = 0;
      state.status = "done";
      emit();
      hooks.onComplete?.({ ...state });
      return true;
    }
    emit();
    return false;
  }

  function get() {
    return { ...state };
  }

  /** @param {Partial<FocusState>} patch */
  function update(patch) {
    if (patch.title != null) state.title = String(patch.title).trim() || "Focus";
    if (patch.durationSec != null) {
      const d = Math.max(60, Number(patch.durationSec) || DEFAULT_MINUTES * 60);
      state.durationSec = d;
      if (!state.running && state.status !== "paused") {
        state.remainingSec = d;
      }
    }
    emit();
    return get();
  }

  function start() {
    if (state.remainingSec <= 0) {
      state.remainingSec = state.durationSec;
    }
    state.running = true;
    state.status = "running";
    state.endsAt = Date.now() + state.remainingSec * 1000;
    emit();
  }

  function pause() {
    if (!state.running) return;
    syncFromClock();
    state.running = false;
    state.endsAt = null;
    state.status = state.remainingSec <= 0 ? "done" : "paused";
    emit();
  }

  function reset() {
    state.running = false;
    state.endsAt = null;
    state.remainingSec = state.durationSec;
    state.status = "idle";
    emit();
  }

  function tick() {
    if (state.running) syncFromClock();
  }

  function startLoop() {
    stopLoop();
    tick();
    timer = window.setInterval(tick, 250);
  }

  function stopLoop() {
    if (timer) window.clearInterval(timer);
    timer = 0;
  }

  // Resume wall-clock if we were mid-run across reload
  if (state.running && state.endsAt != null) {
    syncFromClock();
  } else if (state.running) {
    state.endsAt = Date.now() + state.remainingSec * 1000;
  }

  return {
    get,
    update,
    start,
    pause,
    reset,
    startLoop,
    stopLoop,
    formatRemain,
    progressPct,
    statusLabel,
  };
}
