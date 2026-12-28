import { resolve } from "node:path";
import { defineConfig } from "tsdown";

export default defineConfig({
  entry: { index: "src/index.ts", client: "src/client.ts", schema: "src/schema.ts" },
  outDir: "dist",
  platform: "neutral",
  format: "esm",
  target: ["chrome123", "edge123", "firefox128", "safari18", "ios18.3", "node22"],
  fixedExtension: false,
  exports: false,
  // React Server Components frameworks need the directive on the React code only.
  // The other modules stay callable from server code.
  outputOptions: {
    banner: (chunk) => (chunk.name === "client" ? '"use client";' : ""),
  },
  tsconfig: "tsconfig.app.json",
  dts: { generator: "tsc" },
  alias: { "@": resolve(import.meta.dirname, "src") },
  deps: {
    neverBundle: [
      /^(?:react|react-dom|@tanstack\/react-query|react-error-boundary|zod)(?:\/|$)/,
      // Bundling it would merge the React code with the modules that server code calls.
      "./client.js",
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
        chrome: 123 << 16,
        edge: 123 << 16,
        firefox: 128 << 16,
        safari: 18 << 16,
        ios_saf: (18 << 16) | (3 << 8),
      },
    },
  },
});
