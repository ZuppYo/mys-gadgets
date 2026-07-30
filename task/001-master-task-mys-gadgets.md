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
- [x] Improve: Braun seconds wheel + T5/T6 dark themes → **`v0.2.0`**
- [x] Persist position/size (`tauri-plugin-window-state`)
- [x] Autostart enabled by default (`tauri-plugin-autostart`)
- [ ] Multi-monitor tray picker
- [ ] POC on 3-monitor PC-home

## Phase map

| Phase | Status |
| --- | --- |
| Spec | **locked** `docs/SPEC.md` |
| Research | done |
| Prototype | **approved** F4 Soft Hang |
| Design+DoD | **locked** `docs/DESIGN-DoD.md` |
| MVP | host persist + autostart done · monitor tray open |
| Improve | **v0.2.0 tagged** (seconds wheel + T1–T6) |
| POC | pending (host) |
| Release | **`v0.2.0`** on `master` · remote `ZuppYo/mys-gadgets` |

## Next

1. Multi-monitor: tray/menu เลือกจอ + ย้ายหน้าต่าง
2. POC on top strip / 3 monitors
3. Push/tags sync เมื่อพร้อม (origin set)

Handoff: `task/session.handoff-close.md`
