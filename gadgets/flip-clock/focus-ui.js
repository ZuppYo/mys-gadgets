import { listen } from "@tauri-apps/api/event";
import {
  createFocusEngine,
  formatRemain,
  progressPct,
  statusLabel,
} from "./focus.js";
import {
  loadAlarms,
  listUpcomingAlarms,
  alarmProgressPct,
} from "./alarms.js";

const MAX_ALARM_ROWS = 3;
const escapeHtml = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Mount T3 rails under HH/MM (width = HH+MM frames).
 * - Shows up to 3 upcoming alarms
 * - Hides entirely when no pending alarms and Focus is idle
 *
 * @param {{ openAlarms?: () => void }} [opts]
 */
export function mountFocus(opts = {}) {
  const slot = document.querySelector('[data-role="focus-slot"]');
  const stage = document.querySelector(".stage-ref") || document.body;
  if (!slot) {
    console.warn("focus-slot missing — clock layout not ready");
    return null;
  }

  const stack = document.createElement("div");
  stack.className = "focus-stack";
  stack.dataset.role = "focus-stack";
  slot.appendChild(stack);

  const panelHost = document.createElement("div");
  panelHost.className = "alarm-root";
  panelHost.style.zIndex = "55";
  panelHost.innerHTML = `
    <div class="focus-panel-layer" data-role="focus-panel" hidden>
      <div class="focus-panel-scrim" data-role="focus-scrim"></div>
      <div class="focus-panel" role="dialog" aria-modal="true" aria-label="Focus">
        <div class="focus-panel-head">
          <h2>Focus timer</h2>
          <button type="button" class="focus-panel-close" data-role="focus-close">Close</button>
        </div>
        <form class="focus-form" data-role="focus-form">
          <label>Task title
            <input type="text" name="title" maxlength="80" placeholder="Deep work" required />
          </label>
          <label>Duration (minutes)
            <input type="number" name="minutes" min="1" max="240" value="25" required />
          </label>
          <p class="focus-hint">Under-clock rails show upcoming alarms (up to 3). Focus timer appears only when no alarms are pending.</p>
          <div class="focus-actions">
            <button type="submit" class="primary">Save & Start</button>
            <button type="button" data-role="focus-pause">Pause</button>
            <button type="button" data-role="focus-reset">Reset</button>
          </div>
        </form>
      </div>
    </div>
  `;
  stage.appendChild(panelHost);

  const panel = panelHost.querySelector('[data-role="focus-panel"]');
  const form = panelHost.querySelector('[data-role="focus-form"]');

  /** @type {"alarm"|"focus"|"hidden"} */
  let mode = "hidden";

  const engine = createFocusEngine({
    onChange: () => paint(),
    onComplete: () => paint(),
  });

  function focusShouldShow(state) {
    return state.running || state.status === "paused";
  }

  function alarmRowHtml(item, index, now) {
    const leftSec = Math.max(0, Math.ceil((item.dueAt - now.getTime()) / 1000));
    const status =
      item.alarm.snoozeUntil && item.alarm.snoozeUntil > now.getTime()
        ? "Snoozed"
        : item.alarm.kind === "interval"
          ? `Every ${item.alarm.everyMinutes || 60} min`
          : "Scheduled";
    const pct = alarmProgressPct(item.alarm, item.dueAt, now);
    const secondary = index > 0 ? " is-secondary" : "";
    const done = leftSec <= 0 ? " is-done" : "";
    return `
      <div class="focus-rail${secondary}${done}" data-role="alarm-rail" data-alarm-id="${escapeHtml(item.alarm.id)}" role="button" tabindex="0" title="Open Alarms">
        <div class="row">
          <div class="focus-title">${escapeHtml(item.alarm.label)}</div>
          <div class="focus-count">${formatRemain(leftSec)}</div>
        </div>
        <div class="focus-bar" aria-hidden="true"><span style="width:${pct}%"></span></div>
        <div class="focus-status">${escapeHtml(status)}</div>
      </div>`;
  }

  function focusRowHtml(state) {
    const done = state.status === "done" ? " is-done" : "";
    return `
      <div class="focus-rail${done}" data-role="focus-rail" role="button" tabindex="0" title="Edit Focus timer">
        <div class="row">
          <div class="focus-title">${escapeHtml(state.title)}</div>
          <div class="focus-count">${formatRemain(state.remainingSec)}</div>
        </div>
        <div class="focus-bar" aria-hidden="true"><span style="width:${progressPct(state)}%"></span></div>
        <div class="focus-status">${escapeHtml(statusLabel(state))}</div>
      </div>`;
  }

  function paint() {
    try {
      const now = new Date();
      const upcoming = listUpcomingAlarms(loadAlarms(), now, MAX_ALARM_ROWS);
      const state = engine.get();

      if (upcoming.length) {
        mode = "alarm";
        slot.classList.add("is-visible");
        stack.innerHTML = upcoming.map((item, i) => alarmRowHtml(item, i, now)).join("");
        return;
      }

      if (focusShouldShow(state)) {
        mode = "focus";
        slot.classList.add("is-visible");
        stack.innerHTML = focusRowHtml(state);
        form.title.value = state.title;
        form.minutes.value = String(Math.round(state.durationSec / 60));
        return;
      }

      mode = "hidden";
      slot.classList.remove("is-visible");
      stack.innerHTML = "";
      form.title.value = state.title;
      form.minutes.value = String(Math.round(state.durationSec / 60));
    } catch (err) {
      console.warn("focus paint failed", err);
    }
  }

  function openFocusPanel() {
    paint();
    panel.hidden = false;
    panel.classList.add("is-on");
    form.title.focus();
  }

  function closePanel() {
    panel.classList.remove("is-on");
    panel.hidden = true;
  }

  stack.addEventListener("click", (e) => {
    const rail = e.target.closest(".focus-rail");
    if (!rail) return;
    e.stopPropagation();
    if (rail.dataset.role === "alarm-rail" && typeof opts.openAlarms === "function") {
      opts.openAlarms();
      return;
    }
    openFocusPanel();
  });
  stack.addEventListener("mousedown", (e) => e.stopPropagation());
  stack.addEventListener("dblclick", (e) => e.stopPropagation());
  stack.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const rail = e.target.closest(".focus-rail");
    if (!rail) return;
    e.preventDefault();
    if (rail.dataset.role === "alarm-rail" && typeof opts.openAlarms === "function") {
      opts.openAlarms();
      return;
    }
    openFocusPanel();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = form.title.value.trim() || "Focus";
    const minutes = Math.max(1, Math.min(240, Number(form.minutes.value) || 25));
    engine.update({ title, durationSec: minutes * 60 });
    engine.reset();
    engine.start();
    closePanel();
    paint();
  });

  panelHost.querySelector('[data-role="focus-pause"]').addEventListener("click", (e) => {
    e.stopPropagation();
    const s = engine.get();
    if (s.running) engine.pause();
    else engine.start();
    paint();
  });

  panelHost.querySelector('[data-role="focus-reset"]').addEventListener("click", (e) => {
    e.stopPropagation();
    const title = form.title.value.trim() || "Focus";
    const minutes = Math.max(1, Math.min(240, Number(form.minutes.value) || 25));
    engine.update({ title, durationSec: minutes * 60 });
    engine.reset();
    paint();
  });

  panelHost.querySelector('[data-role="focus-close"]').addEventListener("click", (e) => {
    e.stopPropagation();
    closePanel();
  });
  panelHost.querySelector('[data-role="focus-scrim"]').addEventListener("click", closePanel);

  panelHost.addEventListener("mousedown", (e) => e.stopPropagation());
  panelHost.addEventListener("dblclick", (e) => e.stopPropagation());

  window.addEventListener("mys-alarms-changed", () => paint());

  (async () => {
    try {
      await listen("open-focus", () => openFocusPanel());
    } catch {
      /* browser */
    }
  })();

  paint();
  engine.startLoop();
  window.setInterval(paint, 250);

  return { openPanel: openFocusPanel, closePanel, engine, getMode: () => mode };
}
