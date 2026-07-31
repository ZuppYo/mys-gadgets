---
id: 001-master-task-mys-gadgets
title: mys-gadgets — Windows gadget host + flip clock v1
status: done
created: 2026-07-30
updated: 2026-07-30
owner: mys
---

# Master task — mys-gadgets

## Task Requirement

Ship a Tauri v2 Windows gadget host with first module **digital flip clock** (overlay on user-reserved top strip, multi-monitor, drag, autostart + last position). UI locked to approved **F4 Soft Hang** prototype.

## Progress

- [x] Intake + stack research (Tauri v2)
- [x] Scaffold repo + git-flow (`develop` + `master`)
- [x] HTML prototypes · lock **F4 Soft Hang** (+ layout/meta rules)
- [x] Spec finalize + Design+DoD
- [x] MVP scaffold: Tauri v2 + `gadgets/flip-clock` (dev window runs)
- [x] Improve snapshot: Hierarchy meta · T1–T4 themes · crease fix → **`v0.1.0`**
- [x] Improve: Braun seconds wheel + T5/T6 dark themes → **`v0.2.0`**
- [x] Persist position/size (`tauri-plugin-window-state`)
- [x] Autostart enabled by default (`tauri-plugin-autostart`)
- [x] System tray · skipTaskbar · new app icon · dblclick exclusive fullscreen
- [x] Production Vite bundle fix · release **`v0.3.0`**
- [x] Soft Hang CSS glass · tray opacity menu → **`v0.4.0`**
- [~] Multi-monitor tray picker — **skipped** (ZuppYo)
- [~] POC on 3-monitor PC-home — **skipped** (ZuppYo)
- [ ] Alarms Improve — P1+A2 · scheduled/interval/snooze/sound (`feature/flip-clock-alarms`)

## Phase map

| Phase | Status |
| --- | --- |
| Spec | **locked** `docs/SPEC.md` (+ alarms delta) |
| Research | done |
| Prototype | **approved** F4 Soft Hang · alarm **P1+A2** |
| Design+DoD | **locked** `docs/DESIGN-DoD.md` |
| MVP | host core done · monitor POC skipped |
| Improve | **v0.1.0** → **v0.2.0** → **v0.3.0** → **v0.4.0** · alarms WIP |
| Release | **`v0.4.0`** on `master` |

## Next

1. Finish/verify alarms on `feature/flip-clock-alarms`
2. Optional: digit font pass · monitor picker

Handoff: `task/session.handoff-close.md`
