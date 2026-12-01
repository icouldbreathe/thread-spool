import { discussionMeta, type DiscussionStory } from "./shared";
import { palette } from "./themes";

export default { ...discussionMeta, title: "Discussion/Theme/Light" };

/** The library's own palette. Every public token is also a control under **Theme**. */
export const Default: DiscussionStory = {
  args: { theme: "light" },
  parameters: {
    docs: {
      description: {
        story:
          "The default palette on the host page. The composer card paints itself; the rest of the section is transparent. A host that wants a panel paints the section itself, for example `.thread-spool-root { background: var(--thread-spool-background) }`.",
      },
    },
  },
};

// Paired with Discussion/Theme/Dark: each palette appears in both groups, in the
// same order. Where a palette's own colour reads poorly on its page, a stronger
// shade of the same hue stands in; each description says which. The values match
// docs/user/palettes.md.

export const CatppuccinLatte = {
  ...palette(
    "latte",
    "light",
    { background: "#eff1f5", foreground: "#4c4f69", accent: "#7921dd", error: "#d20f39" },
    "Catppuccin Latte: Base, Text and Red, with Mauve and the grey text in deeper shades so they read on muted surfaces. Contrast 2 strengthens the quiet colours.",
    { tokenContrast: 2, tokenSecondary: "#575970" },
  ),
  name: "Catppuccin Latte",
} satisfies DiscussionStory;

export const Gruvbox = palette(
  "gruvbox",
  "light",
  { background: "#fbf1c7", foreground: "#282828", accent: "#076678", error: "#9d0006" },
  "Gruvbox Light: bg0 with the darkest foreground, fg0, and the faded blue and red the light variant uses for text. Contrast 1.5 strengthens the grey text.",
  { tokenContrast: 1.5 },
);

export const RosePineDawn = {
  ...palette(
    "rosepine",
    "light",
    { background: "#faf4ed", foreground: "#464261", accent: "#286983", error: "#a5566d" },
    "Rosé Pine Dawn: base, pine, and its text, love and grey text in a stronger shade of the same hue. Contrast 1.5 strengthens the quiet colours.",
    { tokenContrast: 1.5, tokenSecondary: "#645f75" },
  ),
  name: "Rosé Pine Dawn",
} satisfies DiscussionStory;

export const TokyoDay = {
  ...palette(
    "tokyoDay",
    "light",
    { background: "#e1e2e7", foreground: "#183c98", accent: "#0058c0", error: "#c70042" },
    "Tokyo Night Day: its background and surface colours, with its blue text, blue accent and red in deeper shades of the same hue so they read. Contrast 2 strengthens the grey text.",
    { tokenContrast: 2, tokenMuted: "#d0d5e3", tokenBorder: "#b4b9d3" },
  ),
  name: "Tokyo Day",
} satisfies DiscussionStory;

export const Nord = palette(
  "nordLight",
  "light",
  { background: "#eceff4", foreground: "#2e3440", accent: "#3f608a", error: "#a94e58" },
  "Nord on Snow Storm: nord6 and nord0, with the Frost blue nord10, Aurora red nord11 and the grey text in deeper shades. Contrast 1.5 strengthens the quiet colours.",
  { tokenContrast: 1.5, tokenSecondary: "#5a5e68" },
);
