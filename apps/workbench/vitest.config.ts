import { fileURLToPath } from "node:url";
import { defineConfig, mergeConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import viteConfig from "./vite.config.ts";

// Every story that is not tagged `!test` runs as a test: it renders, then its play function runs.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      projects: [
        {
          extends: true,
          plugins: [
            storybookTest({
              configDir: fileURLToPath(new URL(".storybook", import.meta.url)),
              storybookScript: "pnpm dev",
            }),
          ],
          // Vitest reloads the page when it finds a dependency late, which fails the run.
          optimizeDeps: { include: ["@icouldbreathe/thread-spool > react-error-boundary"] },
          test: {
            name: "stories",
            // One Chromium page at a time keeps local memory use low. CI uses Vitest's default.
            ...(process.env.CI ? {} : { fileParallelism: false, maxWorkers: 1 }),
            browser: {
              enabled: true,
              provider: playwright(),
              headless: true,
              instances: [{ browser: "chromium" }],
            },
          },
        },
      ],
    },
  }),
);
