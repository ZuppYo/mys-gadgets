# Setup — mys-gadgets (pc-home)

## Prerequisite: Rust (required for Tauri)

pc-home currently has **Node** but **no Rust/cargo**.

Install (PowerShell, user scope):

```powershell
winget install Rustlang.Rustup
# then open a NEW terminal
rustup default stable
rustc --version
cargo --version
```

Also install **WebView2** (usually already present on Win10/11) and VS Build Tools C++ if `cargo` asks for a linker:

```powershell
winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
```

## After Rust is ready

From repo root:

```powershell
cd E:\SRC\ai\my\mys-gadgets
npm create tauri-app@latest . -- --template vanilla --manager npm --yes
# or follow docs/DESIGN-DoD.md once scaffold lands
npm install
npm run tauri dev
```

Frontend for v1: `gadgets/flip-clock/` (approved F4 Soft Hang UI).
