import { resolve } from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: "@thread-spool/mock-adapter",
        replacement: resolve(import.meta.dirname, "../mock-adapter/src/index.ts"),
      },
      // The mock adapter imports the library by name. Without this it loads the built package,
      // whose ThreadSpoolError is a different class from the source's.
      {
        find: /^@icouldbreathe\/thread-spool$/,
        replacement: resolve(import.meta.dirname, "src/index.ts"),
      },
      { find: "@", replacement: resolve(import.meta.dirname, "src") },
    ],
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./test/setup.ts"],
    clearMocks: true,
    restoreMocks: true,
    // Some tests render whole discussions or wait out real retries, which can pass the default 5s
    // on a busy machine.
    testTimeout: 15000,
  },
});
