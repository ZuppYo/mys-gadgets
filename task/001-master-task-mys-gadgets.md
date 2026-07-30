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

Ship a Tauri v2 Windows gadget host with first module **digital flip clock** (overlay on user-reserved top strip, multi-monitor, drag, autostart + last position). Style chosen from HTML prototypes before MVP.

## Progress

- [x] Intake + stack research (Tauri v2 over Wails for always-on; CSS 3D for flip)
- [x] Scaffold repo + git-flow (`develop`)
- [x] HTML prototypes P1–P4 (`prototypes/flip-clock/`)
- [x] ZuppYo direction **P2** + revise: full-frame, thick flap, AM/PM + date
- [ ] ZuppYo confirms revised P2 (or another pass)
- [ ] Spec finalize + Design+DoD (`go`)
- [ ] MVP host + flip-clock module (`go`)
- [ ] POC on 3-monitor PC-home
- [ ] Improve / release (ZuppYo tags)

## Phase map

| Phase | Sub-task | Status |
| --- | --- | --- |
| Spec | in master + `docs/SPEC.md` | draft — style pending |
| Research | stack + animation | done 2026-07-30 |
| Prototype | P1–P4 HTML | **waiting pick** |
| MVP | TBD after pick | pending |
| POC | TBD | pending |
| Improve | TBD | pending |
| Release | ZuppYo tag | pending |

## Next

ZuppYo opens `prototypes/flip-clock/index.html` → reply **P1 / P2 / P3 / P4** → Mys locks style + Design+DoD.
