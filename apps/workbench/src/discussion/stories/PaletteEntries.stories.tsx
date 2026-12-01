import { useArgs } from "storybook/preview-api";
import type { Meta } from "@storybook/react-vite";
import { DiscussionHarness } from "../DiscussionHarness";
import type { DiscussionArgs, WorkbenchArgs } from "../settings";
import { discussionMeta, smallDataset, type DiscussionStory } from "./shared";
import { palettes, paletteStory } from "./themes";

/**
 * The small discussions on the Palettes page. They are docs-only: `!dev` keeps them out of
 * the sidebar, and the page shows each one on its palette's host page. Each export is named
 * after its key in the `palettes` table, capitalised, which the page looks it up by.
 */
export default {
  ...discussionMeta,
  title: "Discussion/Theme/Palette entries",
  tags: ["!dev"],
  // One short root comment with two replies and no nested branch.
  args: { ...discussionMeta.args, ...smallDataset, replyCount: 2, plainRoot: true },
  // Each story is its own fixture: the story id is the instance id.
  render: function Render(args, { id }) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <DiscussionHarness
        {...args}
        instanceId={id}
        bare
        onViewerChange={(viewer) => updateArgs({ viewer })}
      />
    );
  },
} satisfies Meta<DiscussionArgs>;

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
