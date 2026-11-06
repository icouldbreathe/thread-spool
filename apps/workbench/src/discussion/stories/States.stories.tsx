import { showReplyError } from "./interactions";
import { discussionMeta, smallDataset, type DiscussionStory } from "./shared";

export default { ...discussionMeta, title: "Discussion/States" };
export const Empty: DiscussionStory = { args: { ...smallDataset, rootCount: 0 } };
export const Loading: DiscussionStory = {
  args: { ...smallDataset, holdRequests: true },
  parameters: {
    docs: {
      description: {
        story: "Requests remain pending for inspection. Switch stories to leave this state.",
      },
    },
  },
};
export const SignedOut: DiscussionStory = {
  name: "Signed out",
  args: { ...smallDataset, viewer: "guest" },
};
export const Crashed: DiscussionStory = {
  args: { ...smallDataset, crashOnRender: true },
  parameters: {
    docs: {
      description: {
        story:
          "A host component throws while rendering. The discussion boundary shows its fallback; Try again re-renders the same crashing component.",
      },
    },
  },
};

export const CollapsedReplies: DiscussionStory = {
  args: { ...smallDataset, replyCount: 8 },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Hide 8 replies" }));
  },
};
export const NestedReplies: DiscussionStory = {
  args: { ...smallDataset, replyCount: 2, nestedDepth: 5, maxReplyDepth: null },
};
export const CappedIndentation: DiscussionStory = {
  args: {
    ...smallDataset,
    replyCount: 2,
    nestedDepth: 5,
    maxReplyDepth: null,
    maxIndentationDepth: 1,
  },
};
export const ReplyReadFailure: DiscussionStory = {
  args: {
    ...smallDataset,
    replyCount: 8,
    initialFailure: { target: "getReplies", kind: "default" },
  },
  play: async (context) => {
    await showReplyError(context);
  },
};
