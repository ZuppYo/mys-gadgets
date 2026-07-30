# Changelog — mys-gadgets

## [0.2.0] — 2026-07-30

Improve — Braun seconds wheel + dark themes.

- Additive Braun-style seconds wheel (scale rail + continuous 59→00 loop)
- Color themes expanded: T1–T6 (added **T5 Midnight**, **T6 Obsidian**)
- Wheel contrast / alignment polish per theme
- Hierarchy meta + click-to-cycle themes unchanged

### Host follow-up (on develop, post-tag)

- Persist window position/size via `tauri-plugin-window-state`
- Autostart enabled by default via `tauri-plugin-autostart`
- Remote: `https://github.com/ZuppYo/mys-gadgets.git`

## [0.1.0] — 2026-07-30

First tagged Improve snapshot (pre–seconds-wheel).

- Tauri v2 host + F4 Soft Hang flip clock
- Digit font: Barlow Condensed
- Meta: Hierarchy (AM/PM + short date); click to cycle themes
- Color themes T1–T4 (`themes/colors.css`), persist in localStorage
- Crease hairline fix (overlap + opaque crease)
- Preview gallery: `prototypes/flip-clock/meta-variants-preview.html`

### Still open (post-tag)

- Persist window position/size · autostart · multi-monitor tray
- POC on 3 monitors
