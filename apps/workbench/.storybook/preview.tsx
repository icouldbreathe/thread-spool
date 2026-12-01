import type { Preview } from "@storybook/react-vite";
import "@icouldbreathe/thread-spool/style.css";
import "../src/discussion/discussion.css";
import { hostBackgrounds } from "../src/discussion/backgrounds";

const preview = {
  initialGlobals: { backgrounds: { value: "paper" } },
  parameters: {
    layout: "fullscreen",
    controls: { expanded: true },
    backgrounds: { options: hostBackgrounds },
    options: {
      storySort: {
        order: [
          "Workbench",
          "Discussion",
          [
            "Playground",
            "Theme",
            ["Palettes"],
            "Independent instances",
            "States",
            "Errors",
            "Recovery",
            "Direction",
          ],
          "Components",
        ],
      },
    },
  },
} satisfies Preview;

export default preview;
