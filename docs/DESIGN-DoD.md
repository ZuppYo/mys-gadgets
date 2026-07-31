---
title: DESIGN + DoD — mys-gadgets v1
updated: 2026-07-31
status: locked
---

# DESIGN + DoD — v1 Flip Clock

## Design

### Host (Tauri v2)

| Concern | Approach |
| --- | --- |
| Window | Frameless · transparent background · always-on-top · skip taskbar optional |
| Drag | Drag from clock chrome / digit area (`data-tauri-drag-region` or startDragging) |
| Monitors | List via Tauri API · tray/settings to move to monitor N |
| Tray | System tray icon · Show/Hide/Quit · Toggle glass · Glass opacity · no taskbar button (`skipTaskbar`) |
| Fullscreen | Double-click window toggles exclusive fullscreen (covers taskbar); again restores |
| Glass | Soft Hang CSS translucent stage (no OS acrylic — stable when unfocused) |
| Persist | `tauri-plugin-store` or JSON file · restore position on launch |
| Autostart | `tauri-plugin-autostart` |
| Monitors | *(skipped)* tray monitor picker deferred |

### Flip-clock UI

| Concern | Approach |
| --- | --- |
| Animation | F4 Soft Hang keyframes (top fall → hang → bottom settle) |
| Digits | 4-layer flap cells; HH/MM major; SS half W+H |
| Separators | None |
| Seconds wheel | Braun-style vertical reel on the right (option A · additive); tracks SS |
| Meta | Hierarchy under SS (big AM/PM · short date); click meta to cycle color theme |
| Colors | Selectable T1–T6 (`themes/colors.css`) · default T3 · persist `localStorage` |
| Alarms | Frontend engine + `localStorage` · P1 card + A2 motion · tray/right-click settings · Windows Media WAV via Rust |

### Module boundary

- `gadgets/flip-clock/` = pure frontend (HTML/CSS/JS) loadable by Tauri `frontendDist` / Vite
- Host owns OS integration only; no flip logic in Rust for v1

## Definition of Done (MVP)

- [x] Tauri v2 app builds and runs on pc-home (Windows)
- [x] Flip clock matches approved Soft Hang + Hierarchy + themes T1–T6 + seconds wheel
- [x] Window frameless, always-on-top, draggable
- [x] Position (+ size) restored after restart (`tauri-plugin-window-state`)
- [x] Autostart enabled by default (`tauri-plugin-autostart`)
- [ ] Can place on a chosen monitor among ≥2 (ideally 3)
- [x] Docs: SPEC + this DESIGN-DoD committed; master task checkboxes updated

## POC checks (after MVP)

- [ ] Run overnight / full workday without high CPU
- [ ] Verify on all 3 monitors
- [ ] Soft Hang still readable at gadget strip height

## Gate

ZuppYo approved prototype look (2026-07-30) · **proceed to MVP** (`go` implied by “ดำเนินการต่อเลย”).
