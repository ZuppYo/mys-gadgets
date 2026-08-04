import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import {
  createAlarmEngine,
  defaultSoundPath,
} from "./alarms.js";

const WEEK_LABELS = [
  { d: 0, t: "Sun" },
  { d: 1, t: "Mon" },
  { d: 2, t: "Tue" },
  { d: 3, t: "Wed" },
  { d: 4, t: "Thu" },
  { d: 5, t: "Fri" },
  { d: 6, t: "Sat" },
];

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatAlarmMeta(a) {
  if (a.kind === "interval") {
    const mins = a.everyMinutes || 60;
    const next =
      a.nextFireAt != null
        ? new Date(a.nextFireAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
        : "—";
    return `Every ${mins} min · next ~ ${next}` + (a.snoozeUntil ? " · snoozed" : "");
  }
  const rep =
    a.repeat === "weekly"
      ? `weekly ${(a.weekdays || []).map((d) => WEEK_LABELS[d]?.t || d).join(",")}`
      : a.repeat === "daily"
        ? "daily"
        : "once";
  return `${a.time} · ${rep}` + (a.enabled ? "" : " · off");
}

async function playSound(path, enabled) {
  if (!enabled || !path) return;
  try {
    await invoke("play_windows_sound", { path });
  } catch (err) {
    console.warn("alarm sound failed", err);
  }
}

async function loadSoundOptions(selectEl, current) {
  let sounds = [];
  try {
    sounds = await invoke("list_windows_sounds");
  } catch {
    sounds = [{ name: "Alarm01", path: defaultSoundPath() }];
  }
  const preferred = current || defaultSoundPath();
  selectEl.innerHTML = sounds
    .map(
      (s) =>
        `<option value="${escapeHtml(s.path)}" ${
          s.path === preferred ? "selected" : ""
        }>${escapeHtml(s.name)}</option>`
    )
    .join("");
  if (![...selectEl.options].some((o) => o.value === preferred)) {
    const opt = document.createElement("option");
    opt.value = preferred;
    opt.textContent = preferred.split(/[/\\]/).pop() || preferred;
    opt.selected = true;
    selectEl.appendChild(opt);
  }
}

/**
 * Mount alarm UI into the gadget stage.
 */
export function mountAlarms() {
  const stage = document.querySelector(".stage-ref") || document.body;
  const root = document.createElement("div");
  root.className = "alarm-root";
  root.innerHTML = `
    <div class="alarm-popup-layer" data-role="popup" hidden>
      <div class="alarm-scrim" data-role="popup-scrim"></div>
      <div class="alarm-card" role="dialog" aria-modal="true" aria-label="Alarm">
        <span class="alarm-queue-badge" data-role="queue-badge" hidden></span>
        <div class="alarm-kicker">Reminder</div>
        <h2 class="alarm-card-title" data-role="popup-title">Reminder</h2>
        <p class="alarm-card-sub" data-role="popup-sub"></p>
        <div class="alarm-card-actions">
          <button type="button" class="alarm-btn-dismiss" data-role="dismiss">Dismiss</button>
          <button type="button" class="alarm-btn-snooze" data-role="snooze-5">Snooze 5m</button>
          <button type="button" class="alarm-btn-snooze" data-role="snooze-10">Snooze 10m</button>
        </div>
      </div>
    </div>
    <div class="alarm-panel-layer" data-role="panel" hidden>
      <div class="alarm-panel-scrim" data-role="panel-scrim"></div>
      <div class="alarm-panel" role="dialog" aria-modal="true" aria-label="Alarms">
        <div class="alarm-panel-head">
          <h2>Alarms</h2>
          <button type="button" class="alarm-panel-close" data-role="panel-close">Close</button>
        </div>
        <div class="alarm-list" data-role="list"></div>
        <form class="alarm-form" data-role="form">
          <h3 data-role="form-title">Add alarm</h3>
          <input type="hidden" name="editId" value="" data-role="edit-id" />
          <div class="alarm-form-row">
            <label class="grow">Label
              <input type="text" name="label" maxlength="80" placeholder="ดื่มน้ำ" required />
            </label>
            <label>Kind
              <select name="kind">
                <option value="scheduled">Scheduled</option>
                <option value="interval">Interval</option>
              </select>
            </label>
          </div>
          <div class="alarm-form-row" data-role="scheduled-fields">
            <label>Time
              <input type="time" name="time" value="09:00" />
            </label>
            <label>Repeat
              <select name="repeat">
                <option value="once">Once</option>
                <option value="daily">Every day</option>
                <option value="weekly">Weekdays…</option>
              </select>
            </label>
          </div>
          <div class="alarm-weekdays" data-role="weekdays" hidden>
            ${WEEK_LABELS.map(
              (w) =>
                `<label><input type="checkbox" name="wd" value="${w.d}" ${
                  w.d >= 1 && w.d <= 5 ? "checked" : ""
                }/> ${w.t}</label>`
            ).join("")}
          </div>
          <div class="alarm-form-row" data-role="interval-fields" hidden>
            <label>Every (minutes)
              <input type="number" name="everyMinutes" min="1" max="1440" value="60" />
            </label>
          </div>
          <div class="alarm-form-row">
            <label>Snooze default
              <select name="snoozeMinutes">
                <option value="5" selected>5 min</option>
                <option value="10">10 min</option>
              </select>
            </label>
            <label class="grow">Sound
              <span class="sound-pick">
                <select name="soundPath" data-role="sound-select"></select>
                <button type="button" data-role="sound-preview" title="Play selected sound">Play</button>
              </span>
            </label>
          </div>
          <div class="alarm-form-row">
            <label style="flex-direction:row;align-items:center;gap:8px;color:#c5d4e8">
              <input type="checkbox" name="soundEnabled" checked /> Sound on
            </label>
          </div>
          <p class="alarm-hint">Interval next fire starts after you add it; after Dismiss it waits another interval.</p>
          <div class="alarm-form-actions">
            <button type="button" data-role="form-cancel" hidden>Cancel</button>
            <button type="submit" class="primary" data-role="form-submit">Add</button>
          </div>
        </form>
      </div>
    </div>
  `;
  stage.appendChild(root);

  const popup = root.querySelector('[data-role="popup"]');
  const panel = root.querySelector('[data-role="panel"]');
  const listEl = root.querySelector('[data-role="list"]');
  const form = root.querySelector('[data-role="form"]');
  const formTitle = root.querySelector('[data-role="form-title"]');
  const formSubmit = root.querySelector('[data-role="form-submit"]');
  const formCancel = root.querySelector('[data-role="form-cancel"]');
  const editIdInput = root.querySelector('[data-role="edit-id"]');
  const soundSelect = root.querySelector('[data-role="sound-select"]');
  const soundPreview = root.querySelector('[data-role="sound-preview"]');
  const scheduledFields = root.querySelector('[data-role="scheduled-fields"]');
  const intervalFields = root.querySelector('[data-role="interval-fields"]');
  const weekdaysEl = root.querySelector('[data-role="weekdays"]');
  const queueBadge = root.querySelector('[data-role="queue-badge"]');
  const popupTitle = root.querySelector('[data-role="popup-title"]');
  const popupSub = root.querySelector('[data-role="popup-sub"]');

  /** @type {import("./alarms.js").Alarm[]} */
  let queue = [];
  /** @type {import("./alarms.js").Alarm | null} */
  let active = null;
  /** @type {string | null} */
  let editingId = null;

  const engine = createAlarmEngine({
    getQueueBusy: () => active != null,
    onFire: (alarm) => {
      queue.push(alarm);
      showNext();
    },
  });

  function isBusy() {
    return active != null || panel.classList.contains("is-on");
  }

  function showNext() {
    if (active) {
      updateQueueBadge();
      return;
    }
    const next = queue.shift();
    if (!next) {
      popup.classList.remove("is-on");
      popup.hidden = true;
      updateQueueBadge();
      return;
    }
    active = next;
    popupTitle.textContent = next.label || "Reminder";
    if (next.kind === "interval") {
      popupSub.textContent = `Every ${next.everyMinutes || 60} min · Dismiss starts next round`;
    } else {
      const rep = next.repeat || "once";
      popupSub.textContent = `${next.time || ""} · ${rep}`;
    }
    popup.hidden = false;
    popup.classList.remove("is-on");
    void popup.offsetWidth;
    popup.classList.add("is-on");
    updateQueueBadge();
    playSound(next.soundPath, next.soundEnabled);
  }

  function updateQueueBadge() {
    const n = queue.length;
    if (n > 0) {
      queueBadge.hidden = false;
      queueBadge.textContent = `+${n}`;
    } else {
      queueBadge.hidden = true;
    }
  }

  function dismissActive() {
    if (!active) return;
    engine.applyDismiss(active.id);
    active = null;
    showNext();
    renderList();
  }

  function snoozeActive(mins) {
    if (!active) return;
    engine.mutate(active.id, (a) => ({
      ...a,
      snoozeMinutes: mins === 10 ? 10 : 5,
      snoozeUntil: Date.now() + (mins === 10 ? 10 : 5) * 60_000,
    }));
    active = null;
    showNext();
    renderList();
  }

  function openPanel() {
    panel.hidden = false;
    panel.classList.add("is-on");
    resetFormMode();
    renderList();
    loadSoundOptions(soundSelect, defaultSoundPath());
  }

  function closePanel() {
    panel.classList.remove("is-on");
    panel.hidden = true;
    resetFormMode();
  }

  function syncFormKind() {
    const kind = form.kind.value;
    const repeat = form.repeat.value;
    scheduledFields.hidden = kind !== "scheduled";
    intervalFields.hidden = kind !== "interval";
    weekdaysEl.hidden = !(kind === "scheduled" && repeat === "weekly");
  }

  function resetFormMode() {
    editingId = null;
    editIdInput.value = "";
    formTitle.textContent = "Add alarm";
    formSubmit.textContent = "Add";
    formCancel.hidden = true;
    form.label.value = "";
    form.kind.value = "scheduled";
    form.time.value = "09:00";
    form.repeat.value = "once";
    form.everyMinutes.value = "60";
    form.snoozeMinutes.value = "5";
    form.soundEnabled.checked = true;
    form.querySelectorAll('input[name="wd"]').forEach((el) => {
      const d = Number(el.value);
      el.checked = d >= 1 && d <= 5;
    });
    if (soundSelect.options.length) {
      soundSelect.value = defaultSoundPath();
    }
    syncFormKind();
  }

  /**
   * @param {import("./alarms.js").Alarm} a
   */
  function fillFormFromAlarm(a) {
    form.label.value = a.label || "";
    form.kind.value = a.kind === "interval" ? "interval" : "scheduled";
    form.time.value = a.time || "09:00";
    form.repeat.value = a.repeat === "daily" || a.repeat === "weekly" ? a.repeat : "once";
    form.everyMinutes.value = String(a.everyMinutes || 60);
    form.snoozeMinutes.value = a.snoozeMinutes === 10 ? "10" : "5";
    form.soundEnabled.checked = a.soundEnabled !== false;
    const wds = new Set(a.weekdays || [1, 2, 3, 4, 5]);
    form.querySelectorAll('input[name="wd"]').forEach((el) => {
      el.checked = wds.has(Number(el.value));
    });
    loadSoundOptions(soundSelect, a.soundPath || defaultSoundPath());
    syncFormKind();
  }

  /**
   * @param {import("./alarms.js").Alarm} a
   */
  function beginEdit(a) {
    editingId = a.id;
    editIdInput.value = a.id;
    formTitle.textContent = "Edit alarm";
    formSubmit.textContent = "Save";
    formCancel.hidden = false;
    fillFormFromAlarm(a);
    renderList();
    form.label.focus();
    form.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function collectFormFields() {
    const label = form.label.value.trim();
    if (!label) return null;
    const kind = form.kind.value;
    const soundEnabled = form.soundEnabled.checked;
    const soundPath = form.soundPath.value || defaultSoundPath();
    const snoozeMinutes = form.snoozeMinutes.value === "10" ? 10 : 5;
    if (kind === "interval") {
      const everyMinutes = Math.max(1, Number(form.everyMinutes.value) || 60);
      return {
        label,
        kind: "interval",
        everyMinutes,
        soundEnabled,
        soundPath,
        snoozeMinutes,
      };
    }
    const weekdays = [...form.querySelectorAll('input[name="wd"]:checked')].map((el) =>
      Number(el.value)
    );
    return {
      label,
      kind: "scheduled",
      time: form.time.value || "09:00",
      repeat: form.repeat.value,
      weekdays: weekdays.length ? weekdays : [1, 2, 3, 4, 5],
      soundEnabled,
      soundPath,
      snoozeMinutes,
    };
  }

  function renderList() {
    const alarms = engine.list();
    if (!alarms.length) {
      listEl.innerHTML = `<p class="alarm-empty">No alarms yet — add one below.</p>`;
      return;
    }
    listEl.innerHTML = alarms
      .map(
        (a) => `
      <div class="alarm-item ${a.enabled ? "" : "is-disabled"}${
        editingId === a.id ? " is-editing" : ""
      }" data-id="${escapeHtml(a.id)}">
        <label title="Enabled">
          <input type="checkbox" data-act="toggle" ${a.enabled ? "checked" : ""} />
        </label>
        <div>
          <p class="alarm-item-title">${escapeHtml(a.label)}</p>
          <p class="alarm-item-meta">${escapeHtml(formatAlarmMeta(a))}</p>
        </div>
        <div class="alarm-item-actions">
          <button type="button" data-act="edit">Edit</button>
          <button type="button" data-act="delete">Delete</button>
        </div>
      </div>`
      )
      .join("");
  }

  listEl.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    const item = e.target.closest(".alarm-item");
    if (!item) return;
    const id = item.dataset.id;
    const act = btn?.dataset.act || (e.target.matches('input[data-act="toggle"]') ? "toggle" : null);
    if (!act) return;
    e.stopPropagation();
    if (act === "edit") {
      const a = engine.list().find((x) => x.id === id);
      if (a) beginEdit(a);
      return;
    }
    if (act === "delete") {
      if (editingId === id) resetFormMode();
      engine.remove(id);
      renderList();
      return;
    }
    if (act === "toggle") {
      const checked = e.target.checked;
      engine.update(id, {
        enabled: checked,
      });
      const a = engine.list().find((x) => x.id === id);
      if (checked && a?.kind === "interval") {
        engine.update(id, {
          nextFireAt: Date.now() + (a.everyMinutes || 60) * 60_000,
        });
      }
      renderList();
    }
  });

  form.kind.addEventListener("change", syncFormKind);
  form.repeat.addEventListener("change", syncFormKind);
  syncFormKind();

  formCancel.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    resetFormMode();
    renderList();
  });

  soundPreview.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const path = soundSelect.value || defaultSoundPath();
    playSound(path, true);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const fields = collectFormFields();
    if (!fields) return;

    if (editingId) {
      const prev = engine.list().find((x) => x.id === editingId);
      const patch = {
        ...fields,
        snoozeUntil: null,
        paused: false,
        pausedLeftMs: null,
        enabled: prev?.enabled !== false,
      };
      if (fields.kind === "interval") {
        patch.nextFireAt = Date.now() + fields.everyMinutes * 60_000;
        patch.time = undefined;
        patch.repeat = undefined;
        patch.weekdays = undefined;
      } else {
        patch.nextFireAt = null;
        patch.everyMinutes = undefined;
        if (fields.repeat === "once") {
          patch.lastFiredAt = null;
          patch.lastFiredKey = null;
        }
      }
      engine.update(editingId, patch);
      resetFormMode();
      renderList();
      return;
    }

    if (fields.kind === "interval") {
      engine.add({
        ...fields,
        nextFireAt: Date.now() + fields.everyMinutes * 60_000,
        enabled: true,
      });
    } else {
      engine.add({
        ...fields,
        enabled: true,
      });
    }
    form.label.value = "";
    renderList();
  });

  root.querySelector('[data-role="dismiss"]').addEventListener("click", (e) => {
    e.stopPropagation();
    dismissActive();
  });
  root.querySelector('[data-role="snooze-5"]').addEventListener("click", (e) => {
    e.stopPropagation();
    snoozeActive(5);
  });
  root.querySelector('[data-role="snooze-10"]').addEventListener("click", (e) => {
    e.stopPropagation();
    snoozeActive(10);
  });
  root.querySelector('[data-role="panel-close"]').addEventListener("click", (e) => {
    e.stopPropagation();
    closePanel();
  });
  root.querySelector('[data-role="panel-scrim"]').addEventListener("click", closePanel);

  // Don't start window drag from alarm UI
  root.addEventListener("mousedown", (e) => e.stopPropagation());
  root.addEventListener("dblclick", (e) => e.stopPropagation());

  // Clock gesture: right-click → same menu as system tray
  document.addEventListener(
    "contextmenu",
    (e) => {
      if (e.target.closest(".focus-rail, .focus-slot, .focus-rail-menu")) return;
      if (e.target.closest(".alarm-panel-layer.is-on")) return;
      if (e.target.closest("input, textarea, select, button")) {
        if (e.target.closest(".alarm-root")) return;
      }
      if (!e.target.closest(".stage-ref, .clock, body.gadget")) return;
      e.preventDefault();
      e.stopPropagation();
      invoke("popup_app_menu").catch((err) => {
        console.warn("popup_app_menu failed, fallback Alarms panel", err);
        openPanel();
      });
    },
    true
  );

  (async () => {
    try {
      await listen("open-alarms", () => openPanel());
    } catch {
      /* browser */
    }
  })();

  engine.start();

  return {
    openPanel,
    closePanel,
    engine,
    isBusy,
  };
}
