import "./flip.js";
import { getCurrentWindow, currentMonitor } from "@tauri-apps/api/window";
import { PhysicalPosition, PhysicalSize } from "@tauri-apps/api/dpi";

function tauriWindow() {
  try {
    return getCurrentWindow();
  } catch {
    return null;
  }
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

document.addEventListener(
  "dblclick",
  (e) => {
    if (e.target.closest(".clock-meta")) return;
    e.preventDefault();
    e.stopPropagation();
    toggleFullscreen();
  },
  true
);

/**
 * Drag without data-tauri-drag-region — native drag regions treat
 * double-click as maximize (work area only, taskbar still visible).
 */
document.addEventListener("mousedown", (e) => {
  if (e.button !== 0) return;
  if (e.detail > 1) return;
  if (e.target.closest(".clock-meta")) return;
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
})();
