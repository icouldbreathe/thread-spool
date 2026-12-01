import { discussionMeta, type DiscussionStory } from "./shared";
import { palettes, paletteStory } from "./themes";

export default { ...discussionMeta, title: "Discussion/Theme/Dark" };

/**
 * The library's own palette under `color-scheme: dark`.
 *
 * The default palette on a charcoal host page, with no tokens set: `color-scheme: dark` alone
 * picks its dark side. The section itself stays transparent; only the host surface is dark.
 */
export const Default: DiscussionStory = {
  args: { theme: "dark" },
  globals: { backgrounds: { value: "charcoal", grid: false } },
};

// Paired with Discussion/Theme/Light: each palette appears in both groups, in the
// same order. Pure black and directly set colours follow. The colours are in the
// palette table in themes.ts.

export const CatppuccinMocha = paletteStory(palettes.catppuccinMocha);

export const Gruvbox = paletteStory(palettes.gruvboxDark);

export const RosePineMoon = {
  ...paletteStory(palettes.rosePineMoon),
  // Written out: Storybook reads the sidebar name from the literal, not from a call.
  name: "Rosé Pine Moon",
} satisfies DiscussionStory;

export const TokyoNight = paletteStory(palettes.tokyoNight);

export const Nord = paletteStory(palettes.nordDark);

export const Black = paletteStory(palettes.black);

export const Ember = paletteStory(palettes.ember);
