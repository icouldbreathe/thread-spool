import { expect } from "storybook/test";
import { discussionMeta, smallDataset, type DiscussionStory } from "./shared";

/** Discussion states, and layout and configuration cases. */
export default { ...discussionMeta, title: "Discussion/States" };
export const Empty: DiscussionStory = { args: { ...smallDataset, rootCount: 0 } };
/** Requests remain pending for inspection. Switch stories to leave this state. */
export const Loading: DiscussionStory = {
  args: { ...smallDataset, holdRequests: true },
};
/**
 * A host component throws while rendering. The discussion boundary shows its fallback; Try again
 * re-renders the same crashing component.
 */
export const Crashed: DiscussionStory = {
  args: { ...smallDataset, crashOnRender: true },
};

export const CollapsedReplies: DiscussionStory = {
  name: "Collapsed replies",
  args: { ...smallDataset, replyCount: 8 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Hide 8 replies" }));
    await expect(canvas.getByRole("button", { name: "View 8 replies" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  },
};
export const NestedReplies: DiscussionStory = {
  name: "Nested replies",
  args: { ...smallDataset, replyCount: 2, nestedDepth: 5, maxReplyDepth: null },
};
export const CappedIndentation: DiscussionStory = {
  name: "Capped indentation",
  args: {
    ...smallDataset,
    replyCount: 2,
    nestedDepth: 5,
    maxReplyDepth: null,
    maxIndentationDepth: 1,
  },
};

export const NarrowColumn: DiscussionStory = {
  name: "Narrow column",
  args: { ...smallDataset, rootCount: 24, replyCount: 2, width: "320" },
};
