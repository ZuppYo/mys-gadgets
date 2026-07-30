---
id: 001-master-task-mys-gadgets
title: mys-gadgets — Windows gadget host + flip clock v1
status: open
created: 2026-07-30
updated: 2026-07-30
owner: mys
---

# Master task — mys-gadgets

## Task Requirement

Ship a Tauri v2 Windows gadget host with first module **digital flip clock** (overlay on user-reserved top strip, multi-monitor, drag, autostart + last position). UI locked to approved **F4 Soft Hang** prototype.

## Progress

- [x] Intake + stack research (Tauri v2)
- [x] Scaffold repo + git-flow (`develop`)
- [x] HTML prototypes · lock **F4 Soft Hang** (+ layout/meta rules)
- [x] Spec finalize + Design+DoD
- [x] MVP scaffold: Tauri v2 + `gadgets/flip-clock` (dev window runs)
- [ ] Persist position/size + autostart + monitor picker
- [ ] POC on 3-monitor PC-home
- [ ] Improve / release (ZuppYo tags)

## Phase map

| Phase | Status |
| --- | --- |
| Spec | **locked** `docs/SPEC.md` |
| Research | done |
| Prototype | **approved** F4 Soft Hang |
| Design+DoD | **locked** `docs/DESIGN-DoD.md` |
| MVP | in progress |
| POC | pending |
| Release | pending |

## Next

1. ~~Promote UI → `gadgets/flip-clock/`~~ done
2. ~~Rust + Tauri scaffold + `tauri:dev`~~ done (first run OK)
3. Finish DoD host features: persist · autostart · monitor tray
4. POC on 3 monitors
