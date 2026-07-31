---
updated: 2026-07-31 15:01
project: mys-gadgets
branch: develop
phase: released-v0.5.0
---

# Session handoff — mys-gadgets

## Done

- **Released `v0.5.0`** — flip-clock alarms (P1+A2) · T3 next-alarm rails · Pause/Resume · compact rail menu
- Prior: `v0.4.0` glass · `v0.3.0` tray/fullscreen · `v0.2.0` seconds wheel · `v0.1.0` F4 Soft Hang

## Next (resume here)

1. Optional: digit font pass
2. Optional: multi-monitor tray picker (deferred)
3. Day-to-day: Desktop shortcut / release `app.exe` (not debug)

## Reload

1. `CHANGELOG.md` · `VERSION` (`0.5.0`)
2. `docs/SPEC.md` · `docs/DESIGN-DoD.md`
3. `gadgets/flip-clock/alarms.js` · `focus-ui.js` · `alarm-ui.js` · `src-tauri/src/lib.rs`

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
| NSIS setup | `src-tauri\target\release\bundle\nsis\mys-gadgets_0.5.0_x64-setup.exe` |
| Desktop shortcut | `%USERPROFILE%\OneDrive\Desktop\mys-gadgets.lnk` |
| Remote | `https://github.com/ZuppYo/mys-gadgets.git` |
| Tags | `v0.1.0` · `v0.2.0` · `v0.3.0` · `v0.4.0` · `v0.5.0` |

## Notes

- Use **release** `app.exe` — debug loads Vite localhost and fails offline
- Rail right-click: Snooze / Pause·Resume / Manage alarms…
- Glass is CSS-only — wallpaper shows through Soft Hang tint
- Fullscreen is session-only (not persisted)
