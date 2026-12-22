import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "thread-spool-docs",
    compatibilityDate: "2026-12-22",
    domains: ["threadspool.davidcio.me"],
    assets: { notFoundHandling: "404-page" },
  },
});
