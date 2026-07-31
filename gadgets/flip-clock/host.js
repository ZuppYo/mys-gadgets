import "./flip.js";
import { mountAlarms } from "./alarm-ui.js";
import { mountFocus } from "./focus-ui.js";
import { getCurrentWindow, currentMonitor } from "@tauri-apps/api/window";
import { PhysicalPosition, PhysicalSize } from "@tauri-apps/api/dpi";
import { listen } from "@tauri-apps/api/event";

function tauriWindow() {
  try {
    return getCurrentWindow();
  } catch {
    return null;
  }
}

function applyGlassSettings(payload) {
  const on = typeof payload === "boolean" ? payload : Boolean(payload?.on);
  const percent =
    typeof payload === "object" && payload && "percent" in payload
      ? Number(payload.percent)
      : 30;
  document.body.classList.toggle("is-glass", on);
  document.body.style.setProperty(
    "--glass-pct",
    String(Number.isFinite(percent) ? percent : 30)
  );
}

/** Saved outer bounds before exclusive / edge-to-edge cover. */
let restore = null;

/**
 * Toggle cover of the full monitor (including taskbar).
 * Avoids Tauri drag-region dblclick→maximize, which only fills the work area.
 */
async function toggleFullscreen() {
  const win = tauriWindow();
  if (!win) return;

  try {
    if (restore) {
      await win.setFullscreen(false);
      await win.setPosition(new PhysicalPosition(restore.x, restore.y));
      await win.setSize(new PhysicalSize(restore.width, restore.height));
      restore = null;
      document.body.classList.remove("is-fullscreen");
      return;
    }

    const pos = await win.outerPosition();
    const size = await win.outerSize();
    restore = { x: pos.x, y: pos.y, width: size.width, height: size.height };

    const mon = await currentMonitor();
    if (!mon) return;

    try {
      await win.unmaximize();
    } catch {
      /* ignore */
    }
    await win.setFullscreen(false);
    await win.setPosition(
      new PhysicalPosition(mon.position.x, mon.position.y)
    );
    await win.setSize(new PhysicalSize(mon.size.width, mon.size.height));
    await win.setFullscreen(true);
    document.body.classList.add("is-fullscreen");
  } catch (err) {
    console.warn("fullscreen toggle failed", err);
  }
}

const INTERACTIVE =
  "button, input, select, textarea, a, .clock-meta, .focus-rail, .focus-rail-menu, .alarm-card, .alarm-panel, .focus-panel, .alarm-item, .alarm-list, .alarm-form, .focus-form";

document.addEventListener(
  "dblclick",
  (e) => {
    if (e.target.closest(INTERACTIVE)) return;
    e.preventDefault();
    e.stopPropagation();
    toggleFullscreen();
  },
  true
);

/**
 * Drag without data-tauri-drag-region — native drag regions treat
 * double-click as maximize (work area only, taskbar still visible).
 * Do NOT exclude full-screen .alarm-root overlays (pointer-events: none);
 * that previously blocked dragging across the whole window.
 */
document.addEventListener("mousedown", (e) => {
  if (e.button !== 0) return;
  if (e.detail > 1) return;
  if (e.target.closest(INTERACTIVE)) return;
  const win = tauriWindow();
  if (!win) return;
  win.startDragging().catch(() => {});
});

(async () => {
  const win = tauriWindow();
  if (!win) return;
  try {
    document.body.classList.toggle("is-fullscreen", await win.isFullscreen());
  } catch {
    /* ignore */
  }

  applyGlassSettings({ on: true, percent: 30 });
  try {
    await listen("glass-settings", (event) => applyGlassSettings(event.payload));
    await listen("glass-mode", (event) =>
      applyGlassSettings({ on: event.payload, percent: 30 })
    );
  } catch {
    /* browser preview */
  }
})();

/* Mount after drag listeners — isolate failures so drag still works */
try {
  const alarmsApi = mountAlarms();
  mountFocus({
    openAlarms: () => alarmsApi.openPanel(),
    alarmEngine: alarmsApi.engine,
  });
} catch (err) {
  console.error("gadget mount failed", err);
}
