import { resolve } from "node:path";
import { defineConfig } from "tsdown";

export default defineConfig({
  entry: { index: "src/index.ts", schema: "src/schema.ts" },
  outDir: "dist",
  platform: "neutral",
  format: "esm",
  target: ["chrome124", "edge124", "firefox125", "safari17.4", "node22"],
  fixedExtension: false,
  exports: false,
  tsconfig: "tsconfig.app.json",
  dts: { generator: "tsc" },
  alias: { "@": resolve(import.meta.dirname, "src") },
  deps: {
    neverBundle: [
      /^(?:react|react-dom|@tanstack\/react-query|@floating-ui\/react|react-error-boundary|zod)(?:\/|$)/,
    ],
  },
  css: {
    transformer: "lightningcss",
    splitting: false,
    fileName: "style.css",
    inject: false,
    minify: true,
    lightningcss: {
      targets: {
        chrome: 124 << 16,
        edge: 124 << 16,
        firefox: 125 << 16,
        safari: (17 << 16) | (4 << 8),
      },
    },
  },
});
