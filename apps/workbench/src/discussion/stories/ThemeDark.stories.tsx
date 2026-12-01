import { discussionMeta, type DiscussionStory } from "./shared";
import { palette } from "./themes";

export default { ...discussionMeta, title: "Discussion/Theme/Dark" };

/** The library's own palette under `color-scheme: dark`. */
export const Default: DiscussionStory = {
  args: { theme: "dark" },
  globals: { backgrounds: { value: "charcoal", grid: false } },
  parameters: {
    docs: {
      description: {
        story:
          "The default palette on a charcoal host page, with no tokens set: `color-scheme: dark` alone picks its dark side. The section itself stays transparent; only the host surface is dark.",
      },
    },
  },
};

// Paired with Discussion/Theme/Light: each palette appears in both groups, in the
// same order. Pure black and directly set colours follow. Apart from Ember, the
// values match docs/user/palettes.md.

export const CatppuccinMocha = {
  ...palette(
    "mocha",
    "dark",
    { background: "#1e1e2e", foreground: "#cdd6f4", accent: "#cba6f7", error: "#f38ba8" },
    "Catppuccin Mocha: Base, Text, Mauve and Red.",
  ),
  name: "Catppuccin Mocha",
} satisfies DiscussionStory;

export const Gruvbox = palette(
  "gruvboxDark",
  "dark",
  { background: "#282828", foreground: "#ebdbb2", accent: "#84a699", error: "#ff503b" },
  "Gruvbox Dark: bg0 and fg, with the bright blue, bright red and grey text a shade lighter so they read.",
  { tokenSecondary: "#a99e84" },
);

export const RosePineMoon = {
  ...palette(
    "rosepineMoon",
    "dark",
    { background: "#232136", foreground: "#e0def4", accent: "#9ccfd8", error: "#eb6f92" },
    "Rosé Pine Moon: base, text, foam and love. Foam stands in for Dawn's pine, which is too dark to read on Moon.",
  ),
  name: "Rosé Pine Moon",
} satisfies DiscussionStory;

export const TokyoNight = {
  ...palette(
    "tokyo",
    "dark",
    { background: "#1a1b26", foreground: "#c0caf5", accent: "#7aa2f7", error: "#f7768e" },
    "Tokyo Night: background, foreground, blue and red, with the grey text a shade lighter.",
    { tokenSecondary: "#888fb0" },
  ),
  name: "Tokyo Night",
} satisfies DiscussionStory;

export const Nord = palette(
  "nord",
  "dark",
  { background: "#2e3440", foreground: "#eceff4", accent: "#88c0d0", error: "#e28189" },
  "Nord: Polar Night nord0, Snow Storm nord6 and Frost nord8, with the Aurora red nord11 and the grey text in lighter shades; nord11 itself is too soft against nord0.",
  { tokenSecondary: "#acb1b8" },
);

/** True black, as on an OLED screen. */
export const Black = palette(
  "black",
  "dark",
  { background: "#000000", foreground: "#e5e5e5", accent: "#8ab4f8", error: "#f28b82" },
  "Pure black with neutral text and soft blue and red accents.",
);

/** A slate palette with a warm accent, and muted and border colours set directly. */
export const Ember: DiscussionStory = {
  globals: { backgrounds: { value: "ink", grid: false } },
  args: {
    theme: "dark",
    tokenBackground: "#0b1220",
    tokenForeground: "#e2e8f0",
    tokenAccent: "#ffb454",
    tokenMuted: "#1b2026",
    tokenBorder: "#333b44",
    tokenError: "#ff8a8a",
  },
  parameters: {
    docs: {
      description: {
        story:
          "A slate palette with a warm amber accent and neutral muted and border colours, set through the Theme controls. Directly set colours are used as given instead of derived.",
      },
    },
  },
};
