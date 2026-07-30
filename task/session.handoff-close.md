---
updated: 2026-07-30 16:00
project: mys-gadgets
branch: master
phase: released-v0.3.0
---

# Session handoff — mys-gadgets

## Done

- **Released `v0.3.0`** — tray · skipTaskbar · new icon · dblclick exclusive fullscreen · persist + autostart · Vite production fix
- Prior: F4 Soft Hang · Barlow · Hierarchy meta · T1–T6 · seconds wheel · crease fix (`v0.1.0` / `v0.2.0`)
- Multi-monitor tray picker + 3-monitor POC — skipped by ZuppYo

## Next (resume here)

1. Optional: digit font pass (if ZuppYo wants another look)
2. Optional: multi-monitor tray picker (deferred)
3. Day-to-day: run release exe or Desktop shortcut (not `tauri:dev` unless developing)

## Reload

1. `CHANGELOG.md` · `VERSION` (`0.3.0`)
2. `docs/SPEC.md` · `docs/DESIGN-DoD.md`
3. `task/001-master-task-mys-gadgets.md` (status: done)
4. `gadgets/flip-clock/` · `src-tauri/src/lib.rs` · `gadgets/flip-clock/host.js`

## Commands

```powershell
cd E:\SRC\ai\my\mys-gadgets
# daily use (no Vite needed):
& .\src-tauri\target\release\app.exe
# or Desktop shortcut: mys-gadgets.lnk

# develop:
npm run tauri:dev
npm run tauri:build
```

## Artifacts

| Item | Path |
| --- | --- |
| Release EXE | `src-tauri\target\release\app.exe` |
| NSIS setup | `src-tauri\target\release\bundle\nsis\mys-gadgets_0.3.0_x64-setup.exe` |
| Desktop shortcut | `%USERPROFILE%\OneDrive\Desktop\mys-gadgets.lnk` → release exe |
| Remote | `https://github.com/ZuppYo/mys-gadgets.git` |
| Tags | `v0.1.0` · `v0.2.0` · `v0.3.0` |

## Notes

- Debug `target\debug\app.exe` needs Vite — do not use for daily shortcut
- Fullscreen is session-only (not persisted by window-state)
- Commit prefix: `mys: … [USUF-PC-GAMES/pc-home]`
