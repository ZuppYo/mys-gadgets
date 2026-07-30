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
- [x] Scaffold repo + git-flow (`develop` + `master`)
- [x] HTML prototypes · lock **F4 Soft Hang** (+ layout/meta rules)
- [x] Spec finalize + Design+DoD
- [x] MVP scaffold: Tauri v2 + `gadgets/flip-clock` (dev window runs)
- [x] Improve snapshot: Hierarchy meta · T1–T4 themes · crease fix → **`v0.1.0`**
- [ ] Persist position/size + autostart + monitor picker
- [ ] POC on 3-monitor PC-home
- [ ] Next Improve: seconds wheel (option A) after `go`

## Phase map

| Phase | Status |
| --- | --- |
| Spec | **locked** `docs/SPEC.md` |
| Research | done |
| Prototype | **approved** F4 Soft Hang |
| Design+DoD | **locked** `docs/DESIGN-DoD.md` |
| MVP | scaffold done · host DoD leftovers open |
| Improve | **v0.1.0 tagged** (UI polish + themes) |
| POC | pending (host) |
| Release | **`v0.1.0`** on `master` · next tags by ZuppYo |

## Next

1. Host DoD: persist position/size · autostart · multi-monitor tray
2. POC on top strip / 3 monitors
3. Feature: Braun-style seconds wheel (option A) — wait for `go` after this release
4. Optional: create/push GitHub `ZuppYo/mys-gadgets`

Handoff: `task/session.handoff-close.md`
