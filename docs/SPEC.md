---
title: mys-gadgets SPEC
updated: 2026-07-31
status: locked
phase: improve
---

# SPEC — mys-gadgets (v1)

## Intent

Windows desktop **gadget host** with first module **digital flip clock**, sitting on a top-of-screen strip that ZuppYo reserves manually (3 monitors). Aesthetic + smooth Soft Hang animation. Future gadgets plug into the same host.

## Locked decisions (2026-07-30)

| Topic | Decision |
| --- | --- |
| Project name | `mys-gadgets` |
| Path | `ai/my/mys-gadgets` |
| Remote | `https://github.com/ZuppYo/mys-gadgets.git` |
| Shell stack | **Tauri v2** + WebView2 |
| Placement | Overlay on user-reserved top strip (no OS work-area claim) |
| Monitors | Selectable (3 monitors) |
| Interaction | Draggable; persist last position + monitor |
| Autostart | Yes · restore last position |
| Time digits | Local · **12h** · white · **no colon separators** |
| Layout | HH/MM cards large · **SS = 50% width & height** · SS **top-aligned** |
| Meta | **AM/PM + date** in the pocket **under seconds** (amber + soft glow) · not under full clock |
| Flip | **F4 Soft Hang** (staggered dual-flap, ~780ms) |
| Frame fill | Clock row fills gadget window width (edge-to-edge with small pin clearance) |
| Priority | Ahead of mys-lab resume |
| Vault skill | Thin `mys-gadgets` later · specialist deferred |

## Non-goals (v1)

- Multi-gadget layout / dock editor
- World clocks / full calendar
- Full click-through desktop
- Classic Vista sidebar / Rainmeter / Electron

## Improve — Alarms (feature/flip-clock-alarms)

| Topic | Decision |
| --- | --- |
| Popup shell | **P1** Soft Hang card |
| Attention | **A2** bob + amber glow |
| Scheduled | once · daily · weekly (pick weekdays) |
| Interval | next fire = after **Dismiss** (+N min) |
| Snooze | 5 / 10 min (default 5) |
| Sound | optional · WAV from `C:\Windows\Media` |
| Entry | tray **Alarms…** + right-click → **same menu as tray** (Show/Hide/Alarms/Glass/Quit) |
| Popup size | **S2 Comfort** (~400px card) |
| Hidden window | alarm popup only (no force-show); settings tray/menu may show window |

## Architecture

```text
mys-gadgets/
  gadgets/flip-clock/   # Web UI (approved prototype → production)
  src-tauri/            # Tauri host: window, tray, autostart, position, monitors
  prototypes/           # Historical HTML previews (keep)
  docs/ SPEC · DESIGN-DoD
  task/
```

## Config (v1 JSON)

Persisted under app data (machine-local):

- `monitor_id` / index
- `x`, `y`, `width`, `height`
- `always_on_top` (default true)
- `autostart` (default true)

## Prototype SSoT

Approved look/behavior: `prototypes/flip-clock/` → promote to `gadgets/flip-clock/`.
