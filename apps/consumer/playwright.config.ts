import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  fullyParallel: true,
  // One worker keeps local memory use low. CI uses Playwright's default.
  workers: process.env.CI ? undefined : 1,
  // In CI, reject a leftover `test.only` and stop a hung suite before the job's own limit.
  forbidOnly: Boolean(process.env.CI),
  globalTimeout: process.env.CI ? 5 * 60_000 : 0,
  use: {
    baseURL: "http://127.0.0.1:4175",
    headless: true,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "pnpm exec vite preview --host 127.0.0.1 --port 4175 --strictPort",
    url: "http://127.0.0.1:4175",
    reuseExistingServer: false,
  },
});
