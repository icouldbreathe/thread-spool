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
  args: { ...discussionMeta.args, dataset: "realistic", thread: "cold-snap" },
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
 * Pins a gallery story to its own palette, whatever the Palette toolbar holds: Storybook disables
 * the toolbar items of the globals that a story names.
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
export const PaperLight = meta.story(paletteAnnotations(palettes.paperLight));
export const PaperDark = meta.story(paletteAnnotations(palettes.paperDark));
export const SlateLight = meta.story(paletteAnnotations(palettes.slateLight));
export const SlateDark = meta.story(paletteAnnotations(palettes.slateDark));
export const MossLight = meta.story(paletteAnnotations(palettes.mossLight));
export const MossDark = meta.story(paletteAnnotations(palettes.mossDark));
export const PlumLight = meta.story(paletteAnnotations(palettes.plumLight));
export const PlumDark = meta.story(paletteAnnotations(palettes.plumDark));
export const Nord = meta.story(paletteAnnotations(palettes.nord));
export const Black = meta.story(paletteAnnotations(palettes.black));
export const Ember = meta.story(paletteAnnotations(palettes.ember));

/**
 * The story of every palette, by its key in `palettes`. A palette without its story here is a
 * type error.
 */
export const paletteEntries = {
  libraryLight: LibraryLight,
  libraryDark: LibraryDark,
  paperLight: PaperLight,
  paperDark: PaperDark,
  slateLight: SlateLight,
  slateDark: SlateDark,
  mossLight: MossLight,
  mossDark: MossDark,
  plumLight: PlumLight,
  plumDark: PlumDark,
  nord: Nord,
  black: Black,
  ember: Ember,
} satisfies Record<PaletteKey, typeof LibraryLight>;
