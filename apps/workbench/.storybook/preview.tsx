import { definePreview } from "@storybook/react-vite";
import "@icouldbreathe/thread-spool/style.css";
import "../src/discussion/discussion.css";
import { hostBackgrounds } from "../src/discussion/backgrounds";
import { palettes } from "../src/discussion/palettes";
import addonDocs from "@storybook/addon-docs";
import addonA11y from "@storybook/addon-a11y";

export default definePreview({
  globalTypes: {
    palette: {
      description: "A ready-made palette, applied to every story",
      toolbar: {
        title: "Palette",
        icon: "paintbrush",
        dynamicTitle: true,
        items: [
          { value: "none", title: "None" },
          ...Object.entries(palettes).map(([value, { name }]) => ({ value, title: name })),
        ],
      },
    },
  },
  initialGlobals: { backgrounds: { value: "paper" }, palette: "none" },
  parameters: {
    // Violations show as warnings in the Accessibility panel; nothing runs them as tests yet.
    a11y: { test: "todo" },
    layout: "fullscreen",
    controls: { expanded: true },
    backgrounds: { options: hostBackgrounds },
  },
  addons: [addonDocs(), addonA11y()],
});
