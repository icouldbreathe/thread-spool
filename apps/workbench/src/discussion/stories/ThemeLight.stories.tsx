import { discussionMeta, type DiscussionStory } from "./shared";
import { palettes, paletteStory } from "./themes";

export default { ...discussionMeta, title: "Discussion/Theme/Light" };

/**
 * The library's own palette. Every public token is also a control under **Theme**.
 *
 * The default palette on the host page. The composer card paints itself; the rest of the
 * section is transparent. A host that wants a panel paints the section itself, for example
 * `.thread-spool-root { background: var(--thread-spool-background) }`.
 */
export const Default: DiscussionStory = {
  args: { theme: "light" },
};

// Paired with Discussion/Theme/Dark: each palette appears in both groups, in the
// same order. The colours are in the palette table in themes.ts.

export const CatppuccinLatte = paletteStory(palettes.catppuccinLatte);

export const Gruvbox = paletteStory(palettes.gruvboxLight);

export const RosePineDawn = {
  ...paletteStory(palettes.rosePineDawn),
  // Written out: Storybook reads the sidebar name from the literal, not from a call.
  name: "Rosé Pine Dawn",
} satisfies DiscussionStory;

export const TokyoDay = paletteStory(palettes.tokyoDay);

export const Nord = paletteStory(palettes.nordLight);
