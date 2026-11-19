import { useArgs } from "storybook/preview-api";
import { DiscussionHarness } from "../DiscussionHarness";
import type { WorkbenchArgs } from "../settings";
import {
  discussionMeta,
  observeDefault,
  type DiscussionArgs,
  type DiscussionStory,
} from "./shared";

export default { ...discussionMeta, title: "Discussion/Direction" };

/**
 * The same discussion in a left-to-right and a right-to-left document.
 *
 * Nothing in the thread drawing knows about direction: the grid tracks and the strokes are
 * written with logical properties, so the gutter and the corridor move to the inline end and
 * each elbow's border turns on that side too. Two levels of replies make the mirrored stem
 * and branches easy to compare against the layout.
 */
function renderIn(dir: "ltr" | "rtl") {
  return function Render(args: DiscussionArgs) {
    const [, updateArgs] = useArgs<WorkbenchArgs>();
    return (
      <div dir={dir}>
        <DiscussionHarness
          {...args}
          instanceId="default"
          onViewerChange={(viewer) => updateArgs({ viewer })}
          onEvent={observeDefault}
        />
      </div>
    );
  };
}

const directionArgs = {
  rootCount: 1,
  replyCount: 4,
  nestedDepth: 2,
  replyPreviewSize: 4,
  width: "640",
} satisfies Partial<DiscussionArgs>;

export const LeftToRight: DiscussionStory = {
  name: "Left to right",
  args: directionArgs,
  render: renderIn("ltr"),
};

export const RightToLeft: DiscussionStory = {
  name: "Right to left",
  args: directionArgs,
  parameters: {
    docs: {
      description: {
        story:
          "The same tree in an RTL document: the gutter and the corridor are on the inline end, every elbow bends the other way, and clicking the line still toggles the list. Compare with **Left to right**.",
      },
    },
  },
  render: renderIn("rtl"),
};
