import { defineConfig } from "electron-vite";
import web from "./vite.config";

export default defineConfig({
  main: { build: { rollupOptions: { input: "electron/main.ts" } } },
  preload: { build: { rollupOptions: { input: "electron/preload.ts", output: { format: "cjs", entryFileNames: "preload.cjs" } } } },
  renderer: {
    ...web,
    root: ".",
    define: { "import.meta.env.DESKTOP": "true" },
    build: { rollupOptions: { input: "index.html" } },
  },
});
