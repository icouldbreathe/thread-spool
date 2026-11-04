import type { StorybookConfig } from "@storybook/react-vite";

const config = {
  framework: { name: "@storybook/react-vite", options: { strictMode: true } },
  stories: ["../src/workbench/*.stories.tsx"],
} satisfies StorybookConfig;

export default config;
