import type { Preview } from "@storybook/react-vite";
import "@icouldbreathe/thread-spool/style.css";
import "../src/discussion/discussion.css";

const preview = {
  parameters: {
    layout: "fullscreen",
    controls: { expanded: true },
    options: {
      storySort: {
        order: [
          "Discussion",
          ["Playground", "Independent instances", "States", "Errors", "Recovery"],
          "Components",
        ],
      },
    },
  },
} satisfies Preview;

export default preview;
