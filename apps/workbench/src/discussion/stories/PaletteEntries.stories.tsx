import { useArgs } from "storybook/preview-api";
import type { Meta } from "@storybook/react-vite";
import { DiscussionHarness } from "../DiscussionHarness";
import type { DiscussionArgs, WorkbenchArgs } from "../settings";
import { discussionMeta, resolveArgs, type DiscussionStory } from "./shared";
import { globalPalette, paletteArgs, palettes, type Palette, type PaletteKey } from "../palettes";

/**
 * The small discussions on the Palettes page. They are docs-only: `!dev` keeps them out of
 * the sidebar, and the page shows each one on its palette's host page. The page looks each one
 * up in `paletteEntries`, by its key in the `palettes` table.
 */
export default {
  ...discussionMeta,
  title: "Pages/Palette entries",
  tags: ["!dev"],
  // The lookup below is not a story.
  excludeStories: ["paletteEntries"],
  // One short root comment with two replies and no nested branch, from the realistic dataset.
  args: { ...discussionMeta.args, dataset: "realistic", thread: "first-visitor" },
  // Each story is its own fixture: the story id is the instance id.
  render: function Render(args, { id, globals }) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <DiscussionHarness
        {...resolveArgs(args, globalPalette(globals))}
        instanceId={id}
        bare
        onViewerChange={(viewer) => updateArgs({ viewer })}
      />
    );
  },
} satisfies Meta<DiscussionArgs>;

/**
 * A gallery story set through the palette tokens alone, pinned to its own host page and to no
 * toolbar palette: Storybook pins a story to the globals it names and disables their toolbar
 * items for it, so every entry shows its own palette whatever the Palette toolbar holds. The
 * section is transparent and the page is its backdrop. The dark preset supplies
 * `color-scheme: dark`; everything else is derived.
 */
function paletteStory(palette: Palette): DiscussionStory {
  return {
    globals: { backgrounds: { value: palette.host, grid: false }, palette: "none" },
    args: paletteArgs(palette),
    parameters: { docs: { description: { story: palette.note } } },
  };
}

export const LibraryLight: DiscussionStory = paletteStory(palettes.libraryLight);
export const LibraryDark: DiscussionStory = paletteStory(palettes.libraryDark);
export const CatppuccinLatte: DiscussionStory = paletteStory(palettes.catppuccinLatte);
export const CatppuccinMocha: DiscussionStory = paletteStory(palettes.catppuccinMocha);
export const GruvboxLight: DiscussionStory = paletteStory(palettes.gruvboxLight);
export const GruvboxDark: DiscussionStory = paletteStory(palettes.gruvboxDark);
export const RosePineDawn: DiscussionStory = paletteStory(palettes.rosePineDawn);
export const RosePineMoon: DiscussionStory = paletteStory(palettes.rosePineMoon);
export const TokyoDay: DiscussionStory = paletteStory(palettes.tokyoDay);
export const TokyoNight: DiscussionStory = paletteStory(palettes.tokyoNight);
export const NordLight: DiscussionStory = paletteStory(palettes.nordLight);
export const NordDark: DiscussionStory = paletteStory(palettes.nordDark);
export const Black: DiscussionStory = paletteStory(palettes.black);
export const Ember: DiscussionStory = paletteStory(palettes.ember);

/**
 * The story of every palette, by its key in `palettes`. Adding, renaming or removing a palette
 * without its story here is a type error, which the page's own lookup could only report when
 * it rendered. The page reads the stories from here and passes this file's exports as `meta`.
 */
export const paletteEntries = {
  libraryLight: LibraryLight,
  libraryDark: LibraryDark,
  catppuccinLatte: CatppuccinLatte,
  catppuccinMocha: CatppuccinMocha,
  gruvboxLight: GruvboxLight,
  gruvboxDark: GruvboxDark,
  rosePineDawn: RosePineDawn,
  rosePineMoon: RosePineMoon,
  tokyoDay: TokyoDay,
  tokyoNight: TokyoNight,
  nordLight: NordLight,
  nordDark: NordDark,
  black: Black,
  ember: Ember,
} satisfies Record<PaletteKey, DiscussionStory>;
