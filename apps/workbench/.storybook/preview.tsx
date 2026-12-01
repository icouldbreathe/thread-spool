import type { Decorator, Preview } from "@storybook/react-vite";
import "@icouldbreathe/thread-spool/style.css";
import "../src/discussion/discussion.css";
import { hostBackgrounds, isDarkBackground } from "../src/discussion/backgrounds";

/**
 * Backgrounds keeps the chosen option key (`ink`) in globals and the colour in the
 * palette. The workbench only needs the colour: it flips its own chrome for the
 * dark host pages. The page itself is painted by Storybook, not by the workbench.
 */
function hostBackgroundColor(context: Parameters<Decorator>[1]) {
  const global = context.globals.backgrounds;
  const name = typeof global === "string" ? global : global?.value;
  if (!name) return undefined;
  const option = (context.parameters.backgrounds?.options ?? hostBackgrounds)[name];
  return typeof option === "string" ? option : (option?.value ?? name);
}

const withHostBackground: Decorator = (Story, context) => {
  if (!context.title?.startsWith("Discussion")) return <Story />;
  const color = hostBackgroundColor(context);
  const dark = color ? isDarkBackground(color) : false;
  return (
    <div className={dark ? "workbench-host workbench-host-dark" : "workbench-host"}>
      <Story />
    </div>
  );
};

const preview = {
  decorators: [withHostBackground],
  initialGlobals: { backgrounds: { value: "paper" } },
  parameters: {
    layout: "fullscreen",
    controls: { expanded: true },
    backgrounds: { options: hostBackgrounds },
    options: {
      storySort: {
        order: [
          "Discussion",
          ["Playground", "Theme", "Independent instances", "States", "Errors", "Recovery"],
          "Components",
        ],
      },
    },
  },
} satisfies Preview;

export default preview;
