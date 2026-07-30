---
updated: 2026-07-30 17:15
project: mys-gadgets
branch: master
phase: released-v0.4.0
---

# Session handoff — mys-gadgets

## Done

- **Released `v0.4.0`** — Soft Hang CSS glass · tray Toggle + Glass opacity (20–85%) · no OS acrylic (stable when unfocused)
- Prior: `v0.3.0` tray/fullscreen/icon/persist/autostart · `v0.2.0` seconds wheel · `v0.1.0` F4 Soft Hang

## Next (resume here)

1. Optional: digit font pass
2. Optional: multi-monitor tray picker (deferred)
3. Day-to-day: Desktop shortcut / release `app.exe` (not debug)

## Reload

1. `CHANGELOG.md` · `VERSION` (`0.4.0`)
2. `docs/SPEC.md` · `docs/DESIGN-DoD.md`
3. `gadgets/flip-clock/host.js` · `gadget.css` · `src-tauri/src/lib.rs`

## Commands

```powershell
cd E:\SRC\ai\my\mys-gadgets
& .\src-tauri\target\release\app.exe
# Desktop: mys-gadgets.lnk
npm run tauri:dev
npm run tauri:build
```

## Artifacts

| Item | Path |
| --- | --- |
| Release EXE | `src-tauri\target\release\app.exe` |
| NSIS setup | `src-tauri\target\release\bundle\nsis\mys-gadgets_0.4.0_x64-setup.exe` |
| Desktop shortcut | `%USERPROFILE%\OneDrive\Desktop\mys-gadgets.lnk` |
| Remote | `https://github.com/ZuppYo/mys-gadgets.git` |
| Tags | `v0.1.0` · `v0.2.0` · `v0.3.0` · `v0.4.0` |

## Notes

- Glass is CSS-only — wallpaper shows through Soft Hang tint; no desktop blur (Acrylic would solidify on unfocus)
- Fullscreen is session-only (not persisted)
- Commit prefix: `mys: … [USUF-PC-GAMES/pc-home]`
