import type { StorybookConfig } from "@storybook/react-vite";

const config = {
  framework: { name: "@storybook/react-vite", options: { strictMode: true } },
  addons: ["@storybook/addon-docs", "@github-ui/storybook-addon-performance-panel"],
  stories: [
    "../src/**/*.mdx",
    "../src/discussion/**/*.stories.tsx",
    // Folder names under src/components are the sidebar groups, so they carry its capitals.
    { directory: "../src/components", titlePrefix: "Components", files: "**/*.stories.tsx" },
    { directory: "../src/connected", titlePrefix: "Connected", files: "*.stories.tsx" },
  ],
} satisfies StorybookConfig;

export default config;
