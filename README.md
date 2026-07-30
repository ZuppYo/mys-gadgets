# mys-gadgets

Mys-owned Windows desktop gadgets hub. **v1 target:** digital flip clock overlay (top strip).

| | |
| --- | --- |
| Owner | Mys (ZuppYo gates + release tags) |
| Stack (locked) | **Tauri v2** + WebView2 UI |
| Remote | https://github.com/ZuppYo/mys-gadgets.git |
| Path | `{root}/ai/my/mys-gadgets` |

## Current phase

**Prototype pick** — open the HTML previews and tell Mys `P1` / `P2` / `P3` / `P4`.

```text
prototypes/flip-clock/index.html
```

Or from this repo:

```powershell
Start-Process "prototypes\flip-clock\index.html"
```

## Layout (planned)

```text
host/           # Tauri shell: always-on-top, monitors, drag, autostart, position
gadgets/
  flip-clock/   # first module
prototypes/     # HTML style previews (no shell)
docs/           # SPEC · DESIGN-DoD
task/           # iom-todo master + phase subs
```

## Git-flow

`master` (stable) · `develop` (integration) · `feature/*` · release tags by ZuppYo only.
