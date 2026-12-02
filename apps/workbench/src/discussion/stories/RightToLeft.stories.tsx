import preview from "#.storybook/preview";
import type { Decorator } from "@storybook/react-vite";
import { discussionMeta, type DiscussionTypes, type DiscussionArgs } from "./shared";

const unsupported =
  "Right-to-left is not supported yet. These stories are unofficial: they are for inspecting the layout and finding bugs, and promise no behaviour.";

/** Sits outside the `dir` wrapper, inside the host background the shared meta adds. */
const withUnsupportedNote: Decorator = (Story) => (
  <>
    <p className="workbench-note" role="note">
      {unsupported}
    </p>
    <Story />
  </>
);

const meta = preview.type<DiscussionTypes>().meta({
  ...discussionMeta,
  title: "Experimental/Right-to-left",
  tags: ["unsupported"],
  // The first decorator is the innermost: keep the host background last, so it stays outermost.
  decorators: [withUnsupportedNote, ...discussionMeta.decorators],
});

const inDirection =
  (dir: "ltr" | "rtl"): Decorator =>
  (Story) => (
    <div dir={dir}>
      <Story />
    </div>
  );

const directionArgs = {
  // One realistic thread, four levels deep, as the mirrored stem and branches need.
  dataset: "realistic",
  thread: "motion-config",
  replyPreviewSize: 4,
  width: "640",
} satisfies Partial<DiscussionArgs>;

/**
 * The same discussion in a left-to-right and a right-to-left document.
 *
 * Nothing in the thread drawing knows about direction: the grid tracks and the strokes are
 * written with logical properties, so the gutter and the corridor move to the inline end and
 * each elbow's border turns on that side too. Two levels of replies make the mirrored stem
 * and branches easy to compare against the layout.
 */
export const LeftToRight = meta.story({
  name: "Left to right",
  args: directionArgs,
  decorators: [inDirection("ltr")],
});

/**
 * The same tree in an RTL document: the gutter and the corridor are on the inline end, every
 * elbow bends the other way, and clicking the line still toggles the list. Compare with
 * **Left to right**.
 */
export const RightToLeft = meta.story({
  name: "Right to left",
  args: directionArgs,
  decorators: [inDirection("rtl")],
});
