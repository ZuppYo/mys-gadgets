import { defineConfig } from "vite";

export default defineConfig({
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
