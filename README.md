# mys-gadgets

Mys-owned Windows desktop **gadget host**. v1 = digital **flip clock** (F4 Soft Hang).

| | |
| --- | --- |
| Owner | Mys (ZuppYo gates + release tags) |
| Stack | **Tauri v2** + WebView2 |
| Path | `{root}/ai/my/mys-gadgets` |
| Remote | https://github.com/ZuppYo/mys-gadgets.git |

## Run (dev)

```powershell
cd E:\SRC\ai\my\mys-gadgets
npm run tauri:dev
```

Requires: Node 20+, Rust stable (`rustup`), WebView2, MSVC linker.

## Layout

```text
gadgets/flip-clock/   # production UI (approved prototype)
prototypes/           # HTML previews kept for reference
src-tauri/            # Tauri host
docs/SPEC.md · DESIGN-DoD.md · SETUP.md
task/
```

## Locked UI (v1)

- F4 Soft Hang animation
- HH/MM large · SS half W+H · top-aligned · no colons
- AM/PM + date under seconds (amber glow)
- Frameless · always-on-top · transparent chrome

## Next (DoD remaining)

- Persist window position / size
- Autostart
- Multi-monitor picker (tray)
- POC on 3 monitors

See `docs/DESIGN-DoD.md`.
