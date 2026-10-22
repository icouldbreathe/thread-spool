import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": resolve(import.meta.dirname, "src"),
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
  build: {
    lib: {
      entry: resolve(import.meta.dirname, "src/index.ts"),
      name: "ThreadSpool",
      fileName: "thread-spool",
      cssFileName: "style",
    },
    rollupOptions: {
      // Externalize the JSX runtime subpaths too; inlining them pulls
      // CJS/require interop (and process.env.NODE_ENV) into the ESM
      // artifact, which breaks node-environment import.
      external: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
      ],
      output: {
        // Only real browser globals belong here. `react` and `react-dom` ship
        // UMD builds that define them, so the script-tag branch can resolve
        // them.
        //
        // The JSX runtime subpaths are deliberately absent: no React
        // distribution exposes a `react/jsx-runtime` browser global, so there
        // is no name that would make that branch work. Naming one anyway would
        // silence Rollup's MISSING_GLOBAL_NAME warning without fixing
        // anything, turning a visible diagnostic into a silent break.
        //
        // This does not affect the consumption modes package.json actually
        // declares. The UMD artifact's CommonJS branch does
        // `require("react/jsx-runtime")` and its AMD branch declares the
        // `react/jsx-runtime` module id, so both resolve correctly; only the
        // browser-global branch is unsupported. Supporting it would require a
        // second build pass that inlines the JSX runtime for the UMD target
        // only.
        globals: {
          react: "React",
          "react-dom": "ReactDOM",
        },
      },
    },
  },
});
