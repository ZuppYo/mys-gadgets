---
title: mys-gadgets SPEC
updated: 2026-07-30
status: draft-after-intake
phase: prototype-pick
---

# SPEC — mys-gadgets (v1)

## Intent

Windows desktop **gadget host** with first module **digital flip clock**, sitting on a top-of-screen strip that ZuppYo reserves manually (3 monitors). Aesthetic + smooth animation matter. Future gadgets plug into the same host.

## Locked decisions (2026-07-30)

| Topic | Decision |
| --- | --- |
| Project name | `mys-gadgets` |
| Path | `ai/my/mys-gadgets` |
| Remote | `https://github.com/ZuppYo/mys-gadgets.git` |
| Shell stack | **Tauri v2** (WebView2 UI) — preferred over Wails for always-on overlay footprint; flip beauty lives in CSS/frontend |
| Placement | Overlay on user-reserved top strip (app does not claim OS work-area) |
| Monitors | Selectable (ZuppYo has 3) |
| Interaction | Draggable; remember last position |
| Time | Local · **12h** on digits · seconds · smooth thick flip |
| Meta | Small **AM/PM** + **date** under clock (time stays hero) |
| Autostart | Yes · restore last position |
| Priority | Ahead of mys-lab resume |
| Style chrome | Reference look — white digits · amber meta · larger physical cards |
| Flip animation | **F4 Soft Hang** locked |
| Card size | Full-frame (large cards filling stage width) |
| Meta color | Amber-orange bloom on AM/PM + date only |

## Non-goals (v1)

- Multi-gadget layout / dock editor
- Alarm / timers / world clocks
- Full click-through desktop (unless needed later)
- Classic Vista sidebar / Rainmeter skin format
- Electron (too heavy for always-on)

## Prototype catalog

| ID | Name | Notes |
| --- | --- | --- |
| P1 | Classic Split-Flap | Closest to piliapp reference |
| P2 | Soft Mechanical | Richer easing / bevel / glow |
| P3 | Crisp Minimal | Faster, thinner, quieter |
| P4 | Smooth Morph | Crossfade + tilt (not true flap) |

Preview: `prototypes/flip-clock/index.html`

## Architecture (planned)

- **Host:** Tauri window(s) — frameless, always-on-top, transparent chrome, tray, autostart, monitor list, position persist
- **Gadget module:** `gadgets/flip-clock` — UI + tick; style tokens from chosen prototype
- **Vault:** project card + later thin skill `mys-gadgets` (specialist deferred)

## Open after style pick

- Exact default size / recommended strip height
- Tray menu IA
- Config file format (JSON)
- DoD for MVP (to land in task + DESIGN-DoD)
