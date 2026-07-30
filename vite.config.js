import { defineConfig } from "vite";

export default defineConfig({
  // Relative asset URLs — required for Tauri production (custom protocol)
  base: "./",
  root: "gadgets/flip-clock",
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
  },
  build: {
    outDir: "../../dist",
    emptyOutDir: true,
  },
});
