# Changelog — mys-gadgets

## [Unreleased] — feature/flip-clock-alarms

Flip-clock alarms (P1 Soft Hang card + A2 attention).

- Scheduled: once / daily / weekly (weekdays)
- Interval: next round after Dismiss
- In-window popup · Snooze 5/10 · optional Windows Media sound
- Entry: tray **Alarms…** · right-click clock → **same menu as tray**
- Popup size **S2 Comfort** (~400px)
- Focus countdown **T3** under HH/MM — shows **next alarm** label + ETA when enabled; Focus timer is fallback (tray Focus…)
- HTML previews: `prototypes/flip-clock/alarm-popup-preview.html` · `alarm-attention-preview.html` · `alarm-popup-size-preview.html` · `task-status-preview.html`

## [0.4.0] — 2026-07-30

Glass mode — Soft Hang translucent stage.

- Tray **Toggle glass** + **Glass opacity** (20–85%)
- CSS-only glass (no OS acrylic) — stays translucent when window loses focus
- Soft Hang charcoal + creamy-blue ambient (same tone as pre-toggle stage)
- Default opacity 30% for clearer wallpaper see-through

## [0.3.0] — 2026-07-30

Host shell — tray, fullscreen, permanent release build.

- System tray icon (Show / Hide / Quit) · hide taskbar button (`skipTaskbar`)
- New flip-tile app icon (transparent corners)
- Double-click toggles exclusive fullscreen (covers taskbar); again restores prior size
- Persist position/size (`tauri-plugin-window-state`) · autostart on by default
- Vite production fix: `base: "./"` + bundle `flip.js` via `host.js` (blank release screen)
- Multi-monitor tray picker + 3-monitor POC — **skipped** (ZuppYo)

## [0.2.0] — 2026-07-30

Improve — Braun seconds wheel + dark themes.

- Additive Braun-style seconds wheel (scale rail + continuous 59→00 loop)
- Color themes expanded: T1–T6 (added **T5 Midnight**, **T6 Obsidian**)
- Wheel contrast / alignment polish per theme
- Hierarchy meta + click-to-cycle themes unchanged

## [0.1.0] — 2026-07-30

First tagged Improve snapshot (pre–seconds-wheel).

- Tauri v2 host + F4 Soft Hang flip clock
- Digit font: Barlow Condensed
- Meta: Hierarchy (AM/PM + short date); click to cycle themes
- Color themes T1–T4 (`themes/colors.css`), persist in localStorage
- Crease hairline fix (overlap + opaque crease)
- Preview gallery: `prototypes/flip-clock/meta-variants-preview.html`
