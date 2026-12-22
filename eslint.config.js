import storybook from "eslint-plugin-storybook";

import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["dist"]),
  {
    files: ["**/*.{ts,tsx}"],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
  },
  {
    files: ["apps/workbench/tests/**/*.mjs", "packages/mock-adapter/tests/**/*.mjs"],
    extends: [js.configs.recommended],
    languageOptions: {
      globals: globals.node,
    },
  },
  {
    // Stories, preview configuration and compile-only fixtures are not React component exports.
    files: [
      "apps/workbench/src/**/*.stories.tsx",
      "apps/workbench/.storybook/preview.tsx",
      "apps/consumer/tests/contract.tsx",
    ],
    rules: { "react-refresh/only-export-components": "off" },
  },
  {
    // A context's provider and the hook that reads it share a file.
    files: ["packages/thread-spool/src/react/**/*Context.tsx"],
    rules: { "react-refresh/only-export-components": "off" },
  },
  {
    files: ["packages/thread-spool/src/core/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "react",
            "react/*",
            "react-dom",
            "react-dom/*",
            "@/react/**",
            "**/react/**",
            "@/transport/**",
            "**/transport/**",
            "@tanstack/react-query",
            "@tanstack/react-query/*",
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        "window",
        "document",
        "localStorage",
        "sessionStorage",
        "fetch",
        "XMLHttpRequest",
        "WebSocket",
      ],
    },
  },
  {
    files: ["packages/thread-spool/src/react/client/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@/react/ui/**",
            "**/ui/**",
            "**/ThreadSpool",
            "**/ThreadSpool.*",
            "@/transport/**",
            "**/transport/**",
            "@/index",
            "@/index.*",
            "**/../index",
            "**/../index.*",
          ],
        },
      ],
    },
  },
  {
    files: ["packages/thread-spool/src/react/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@tanstack/react-query",
            "@tanstack/react-query/*",
            "@/transport/**",
            "**/transport/**",
            "@/index",
            "@/index.*",
            "**/../index",
            "**/../index.*",
          ],
        },
      ],
    },
  },
  {
    files: ["packages/thread-spool/src/transport/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            "@/react/**",
            "**/react/**",
            "@/index",
            "@/index.*",
            "**/../index",
            "**/../index.*",
          ],
        },
      ],
    },
  },
  {
    files: ["packages/thread-spool/{src,test}/**/*.{ts,tsx}"],
    ignores: ["packages/thread-spool/test/behavior/helpers/openDiscussion.tsx"],
    rules: {
      // Not the core rule, whose options for each layer above would replace these.
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@thread-spool/mock-adapter", "**/mock-adapter/**"],
              message: "Only behavior tests use the mock adapter, through openDiscussion.",
            },
          ],
        },
      ],
    },
  },
  ...storybook.configs["flat/recommended"],
]);
