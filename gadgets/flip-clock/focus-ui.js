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
  applySnooze,
  applyPause,
  applyResume,
} from "./alarms.js";

const MAX_ALARM_ROWS = 3;
const escapeHtml = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

/**
 * Mount T3 rails under HH/MM.
 * Hover/click opens a per-task submenu (not the full Alarms manager).
 * Countdown updates in-place so hover menus are not destroyed every tick.
 *
 * @param {{
 *   openAlarms?: () => void,
 *   alarmEngine?: { update: Function, mutate: Function, applySnooze: Function, list: Function },
 * }} [opts]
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
          <p class="focus-hint">Right-click a task rail for Snooze / Disable / Manage. Focus timer appears only when no alarms are pending.</p>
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
  let hideMenuTimer = 0;

  const engine = createFocusEngine({
    onChange: () => paint(),
    onComplete: () => paint(),
  });

  function focusShouldShow(state) {
    return state.running || state.status === "paused";
  }

  function closeAllMenus() {
    if (hideMenuTimer) {
      window.clearTimeout(hideMenuTimer);
      hideMenuTimer = 0;
    }
    stack.querySelectorAll(".focus-rail.is-menu-open").forEach((el) => {
      el.classList.remove("is-menu-open", "is-menu-down");
    });
  }

  /** Prefer upward; flip down only if clipped by stage/window top. */
  function placeMenu(rail) {
    rail.classList.remove("is-menu-down");
    const menu = rail.querySelector(".focus-rail-menu");
    if (!menu) return;
    requestAnimationFrame(() => {
      if (!rail.classList.contains("is-menu-open")) return;
      const rect = menu.getBoundingClientRect();
      const stage = document.querySelector(".stage-ref") || document.documentElement;
      const bounds = stage.getBoundingClientRect();
      if (rect.top < bounds.top + 4) {
        rail.classList.add("is-menu-down");
      }
    });
  }

  function openMenu(rail) {
    closeAllMenus();
    rail.classList.add("is-menu-open");
    placeMenu(rail);
  }

  function remainingSecFor(item, now) {
    if (item.alarm.paused) {
      const left = Number(item.alarm.pausedLeftMs);
      return Math.max(0, Math.ceil((Number.isFinite(left) ? left : 0) / 1000));
    }
    return Math.max(0, Math.ceil((item.dueAt - now.getTime()) / 1000));
  }

  function statusFor(item, now) {
    if (item.alarm.paused) return "Paused";
    if (item.alarm.snoozeUntil && item.alarm.snoozeUntil > now.getTime()) return "Snoozed";
    if (item.alarm.kind === "interval") return `Every ${item.alarm.everyMinutes || 60} min`;
    return "Scheduled";
  }

  function alarmRowHtml(item, index, now) {
    const leftSec = remainingSecFor(item, now);
    const status = statusFor(item, now);
    const pct = item.alarm.paused
      ? alarmProgressPct(
          { ...item.alarm, paused: false },
          now.getTime() + (Number(item.alarm.pausedLeftMs) || 0),
          now
        )
      : alarmProgressPct(item.alarm, item.dueAt, now);
    const secondary = index > 0 ? " is-secondary" : "";
    const done = leftSec <= 0 && !item.alarm.paused ? " is-done" : "";
    const dueLabel = item.alarm.paused
      ? "Paused"
      : new Date(item.dueAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
    const pauseLabel = item.alarm.paused ? "Resume" : "Pause";
    const pauseAct = item.alarm.paused ? "resume" : "pause";
    return `
      <div class="focus-rail${secondary}${done}" data-role="alarm-rail" data-alarm-id="${escapeHtml(item.alarm.id)}" data-paused="${item.alarm.paused ? "1" : "0"}">
        <div class="focus-rail-main" role="button" tabindex="0">
          <div class="row">
            <div class="focus-title" data-role="title">${escapeHtml(item.alarm.label)}</div>
            <div class="focus-count" data-role="count">${formatRemain(leftSec)}</div>
          </div>
          <div class="focus-bar" aria-hidden="true"><span data-role="bar" style="width:${pct}%"></span></div>
          <div class="focus-status" data-role="status">${escapeHtml(status)}</div>
        </div>
        <div class="focus-rail-menu" role="menu" aria-label="Task actions">
          <div class="focus-rail-menu-meta" data-role="menu-meta">Next ~ ${escapeHtml(dueLabel)}</div>
          <button type="button" role="menuitem" data-act="snooze">Snooze 5m</button>
          <button type="button" role="menuitem" data-act="${pauseAct}" data-role="pause-btn">${pauseLabel}</button>
          <button type="button" role="menuitem" data-act="manage">Manage alarms…</button>
        </div>
      </div>`;
  }

  function focusRowHtml(state) {
    const done = state.status === "done" ? " is-done" : "";
    return `
      <div class="focus-rail${done}" data-role="focus-rail">
        <div class="focus-rail-main" role="button" tabindex="0">
          <div class="row">
            <div class="focus-title" data-role="title">${escapeHtml(state.title)}</div>
            <div class="focus-count" data-role="count">${formatRemain(state.remainingSec)}</div>
          </div>
          <div class="focus-bar" aria-hidden="true"><span data-role="bar" style="width:${progressPct(state)}%"></span></div>
          <div class="focus-status" data-role="status">${escapeHtml(statusLabel(state))}</div>
        </div>
        <div class="focus-rail-menu" role="menu" aria-label="Focus actions">
          <button type="button" role="menuitem" data-act="focus-edit">Edit focus…</button>
          <button type="button" role="menuitem" data-act="focus-pause">${state.running ? "Pause" : "Resume"}</button>
          <button type="button" role="menuitem" data-act="focus-reset">Reset</button>
        </div>
      </div>`;
  }

  function patchAlarmRow(row, item, now) {
    const leftSec = remainingSecFor(item, now);
    const status = statusFor(item, now);
    const pct = item.alarm.paused
      ? alarmProgressPct(
          { ...item.alarm, paused: false },
          now.getTime() + (Number(item.alarm.pausedLeftMs) || 0),
          now
        )
      : alarmProgressPct(item.alarm, item.dueAt, now);
    const title = row.querySelector('[data-role="title"]');
    const count = row.querySelector('[data-role="count"]');
    const bar = row.querySelector('[data-role="bar"]');
    const statusEl = row.querySelector('[data-role="status"]');
    const meta = row.querySelector('[data-role="menu-meta"]');
    const pauseBtn = row.querySelector('[data-role="pause-btn"]');
    if (title) title.textContent = item.alarm.label;
    if (count) count.textContent = formatRemain(leftSec);
    if (bar) bar.style.width = `${pct}%`;
    if (statusEl) statusEl.textContent = status;
    if (meta) {
      meta.textContent = item.alarm.paused
        ? "Paused"
        : `Next ~ ${new Date(item.dueAt).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })}`;
    }
    if (pauseBtn) {
      pauseBtn.textContent = item.alarm.paused ? "Resume" : "Pause";
      pauseBtn.dataset.act = item.alarm.paused ? "resume" : "pause";
    }
    row.dataset.paused = item.alarm.paused ? "1" : "0";
    row.classList.toggle("is-done", leftSec <= 0 && !item.alarm.paused);
  }

  function patchFocusRow(row, state) {
    const title = row.querySelector('[data-role="title"]');
    const count = row.querySelector('[data-role="count"]');
    const bar = row.querySelector('[data-role="bar"]');
    const statusEl = row.querySelector('[data-role="status"]');
    const pauseBtn = row.querySelector('[data-act="focus-pause"]');
    if (title) title.textContent = state.title;
    if (count) count.textContent = formatRemain(state.remainingSec);
    if (bar) bar.style.width = `${progressPct(state)}%`;
    if (statusEl) statusEl.textContent = statusLabel(state);
    if (pauseBtn) pauseBtn.textContent = state.running ? "Pause" : "Resume";
    row.classList.toggle("is-done", state.status === "done");
  }

  function paint() {
    try {
      const now = new Date();
      const upcoming = listUpcomingAlarms(loadAlarms(), now, MAX_ALARM_ROWS);
      const state = engine.get();

      if (upcoming.length) {
        mode = "alarm";
        slot.classList.add("is-visible");
        const ids = upcoming.map((u) => u.alarm.id).join("|");
        if (stack.dataset.ids !== ids || stack.dataset.mode !== "alarm") {
          const openId = stack.querySelector(".focus-rail.is-menu-open")?.dataset.alarmId;
          stack.dataset.ids = ids;
          stack.dataset.mode = "alarm";
          stack.innerHTML = upcoming.map((item, i) => alarmRowHtml(item, i, now)).join("");
          if (openId) {
            const row = stack.querySelector(`[data-alarm-id="${CSS.escape(openId)}"]`);
            if (row) {
              row.classList.add("is-menu-open");
              placeMenu(row);
            }
          }
        } else {
          upcoming.forEach((item, i) => {
            const row = stack.children[i];
            if (row) patchAlarmRow(row, item, now);
          });
        }
        return;
      }

      if (focusShouldShow(state)) {
        mode = "focus";
        slot.classList.add("is-visible");
        if (stack.dataset.mode !== "focus") {
          const wasOpen = stack.querySelector(".focus-rail.is-menu-open");
          stack.dataset.mode = "focus";
          stack.dataset.ids = "focus";
          stack.innerHTML = focusRowHtml(state);
          if (wasOpen) {
            const row = stack.querySelector(".focus-rail");
            if (row) {
              row.classList.add("is-menu-open");
              placeMenu(row);
            }
          }
        } else {
          const row = stack.querySelector(".focus-rail");
          if (row) patchFocusRow(row, state);
        }
        form.title.value = state.title;
        form.minutes.value = String(Math.round(state.durationSec / 60));
        return;
      }

      mode = "hidden";
      slot.classList.remove("is-visible");
      stack.dataset.mode = "";
      stack.dataset.ids = "";
      stack.innerHTML = "";
      form.title.value = state.title;
      form.minutes.value = String(Math.round(state.durationSec / 60));
    } catch (err) {
      console.warn("focus paint failed", err);
    }
  }

  function openFocusPanel() {
    closeAllMenus();
    paint();
    panel.hidden = false;
    panel.classList.add("is-on");
    form.title.focus();
  }

  function closePanel() {
    panel.classList.remove("is-on");
    panel.hidden = true;
  }

  function runAlarmAction(id, act) {
    const eng = opts.alarmEngine;
    if (act === "manage") {
      closeAllMenus();
      opts.openAlarms?.();
      return;
    }
    if (!eng) return;
    if (act === "disable") {
      eng.update(id, { enabled: false });
      closeAllMenus();
      paint();
      return;
    }
    if (act === "pause") {
      eng.mutate(id, (a) => applyPause(a));
      closeAllMenus();
      paint();
      return;
    }
    if (act === "resume") {
      eng.mutate(id, (a) => applyResume(a));
      closeAllMenus();
      paint();
      return;
    }
    if (act === "snooze") {
      eng.mutate(id, (a) => applySnooze({ ...a, snoozeMinutes: 5 }));
      closeAllMenus();
      paint();
    }
  }

  stack.addEventListener(
    "contextmenu",
    (e) => {
      const rail = e.target.closest(".focus-rail");
      if (!rail || !stack.contains(rail)) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      openMenu(rail);
    },
    true
  );

  stack.addEventListener("click", (e) => {
    const actBtn = e.target.closest("[data-act]");
    const rail = e.target.closest(".focus-rail");

    if (actBtn && rail) {
      e.stopPropagation();
      const act = actBtn.dataset.act;
      if (rail.dataset.role === "alarm-rail") {
        runAlarmAction(rail.dataset.alarmId, act);
        return;
      }
      if (act === "focus-edit") {
        openFocusPanel();
        return;
      }
      if (act === "focus-pause") {
        const s = engine.get();
        if (s.running) engine.pause();
        else engine.start();
        paint();
        return;
      }
      if (act === "focus-reset") {
        engine.reset();
        paint();
      }
      return;
    }

    // Left-click outside menu items closes menu (does not open Alarms)
    if (!e.target.closest(".focus-rail-menu")) {
      closeAllMenus();
    }
  });

  document.addEventListener(
    "mousedown",
    (e) => {
      if (!e.target.closest(".focus-rail.is-menu-open")) closeAllMenus();
    },
    true
  );

  stack.addEventListener("mousedown", (e) => e.stopPropagation());
  stack.addEventListener("dblclick", (e) => e.stopPropagation());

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
