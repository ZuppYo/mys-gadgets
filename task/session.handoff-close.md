---
updated: 2026-08-04 11:11
project: mys-gadgets
branch: develop
phase: released-v0.5.1
---

# Session handoff — mys-gadgets

## Done

- **Released `v0.5.1`** — adaptive T3 remain · rail menu upward · Alarms Edit · Sound Play preview
- Prior: `v0.5.0` alarms+T3 · `v0.4.0` glass · `v0.3.0` tray/fullscreen · `v0.2.0` wheel · `v0.1.0` Soft Hang

## Next (resume here)

1. Optional: digit font pass
2. Optional: multi-monitor tray picker (deferred)
3. Day-to-day: Desktop shortcut / release `app.exe` (not debug)

## Reload

1. `CHANGELOG.md` · `VERSION` (`0.5.1`)
2. `docs/SPEC.md` · `docs/DESIGN-DoD.md`
3. `gadgets/flip-clock/focus.js` · `focus-ui.js` · `alarm-ui.js` · `src-tauri/src/lib.rs`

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
| NSIS setup | `src-tauri\target\release\bundle\nsis\mys-gadgets_0.5.1_x64-setup.exe` |
| Desktop shortcut | `%USERPROFILE%\OneDrive\Desktop\mys-gadgets.lnk` |
| Remote | `https://github.com/ZuppYo/mys-gadgets.git` |
| Tags | `v0.1.0` … `v0.5.0` · `v0.5.1` |
| GitHub Release | https://github.com/ZuppYo/mys-gadgets/releases/tag/v0.5.1 |

## Notes

- Use **release** `app.exe` — debug loads Vite localhost and fails offline
- Rail right-click: Snooze / Pause·Resume / Manage alarms… (menu opens upward)
- Remain format: `<1h` MM:SS · `<24h` H:MM:SS · `≥24h` Nd HH:MM
- Scheduled progress bar fills only in the last hour before due
- Glass is CSS-only — wallpaper shows through Soft Hang tint
- Fullscreen is session-only (not persisted)
