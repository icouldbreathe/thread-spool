import preview from "#.storybook/preview";
import { useArgs } from "storybook/preview-api";
import { DiscussionHarness } from "../DiscussionHarness";
import type { WorkbenchArgs } from "../settings";
import { discussionMeta, type DiscussionTypes, resolveArgs } from "./shared";
import { globalPalette, paletteArgs, palettes, type Palette, type PaletteKey } from "../palettes";

const meta = preview.type<DiscussionTypes>().meta({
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
  parameters: {
    docs: {
      description: {
        component:
          "The small discussions on the Palettes page. They are docs-only: `!dev` keeps them out of the sidebar, and the page shows each one on its palette's host page. The page looks each one up in `paletteEntries`, by its key in the `palettes` table.",
      },
    },
  },
});

/**
 * A gallery story set through the palette tokens alone, pinned to its own host page and to no
 * toolbar palette: Storybook pins a story to the globals it names and disables their toolbar
 * items for it, so every entry shows its own palette whatever the Palette toolbar holds. The
 * section is transparent and the page is its backdrop. The dark preset supplies
 * `color-scheme: dark`; everything else is derived.
 */
function paletteAnnotations(palette: Palette) {
  return {
    globals: { backgrounds: { value: palette.host, grid: false }, palette: "none" },
    args: paletteArgs(palette),
    parameters: { docs: { description: { story: palette.note } } },
  };
}

export const LibraryLight = meta.story(paletteAnnotations(palettes.libraryLight));
export const LibraryDark = meta.story(paletteAnnotations(palettes.libraryDark));
export const CatppuccinLatte = meta.story(paletteAnnotations(palettes.catppuccinLatte));
export const CatppuccinMocha = meta.story(paletteAnnotations(palettes.catppuccinMocha));
export const GruvboxLight = meta.story(paletteAnnotations(palettes.gruvboxLight));
export const GruvboxDark = meta.story(paletteAnnotations(palettes.gruvboxDark));
export const RosePineDawn = meta.story(paletteAnnotations(palettes.rosePineDawn));
export const RosePineMoon = meta.story(paletteAnnotations(palettes.rosePineMoon));
export const TokyoDay = meta.story(paletteAnnotations(palettes.tokyoDay));
export const TokyoNight = meta.story(paletteAnnotations(palettes.tokyoNight));
export const NordLight = meta.story(paletteAnnotations(palettes.nordLight));
export const NordDark = meta.story(paletteAnnotations(palettes.nordDark));
export const Black = meta.story(paletteAnnotations(palettes.black));
export const Ember = meta.story(paletteAnnotations(palettes.ember));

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
} satisfies Record<PaletteKey, typeof LibraryLight>;
