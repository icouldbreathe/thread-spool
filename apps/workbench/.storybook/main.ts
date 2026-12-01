import type { StorybookConfig } from "@storybook/react-vite";

const config = {
  framework: { name: "@storybook/react-vite", options: { strictMode: true } },
  addons: ["@storybook/addon-docs", "@github-ui/storybook-addon-performance-panel"],
  stories: ["../src/**/*.mdx", "../src/**/*.stories.tsx"],
} satisfies StorybookConfig;

export default config;
