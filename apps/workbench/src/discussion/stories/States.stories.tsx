import { expect } from "storybook/test";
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
    await expect(canvas.getByRole("button", { name: "View 8 replies" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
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

export const UnknownTotal: DiscussionStory = {
  name: "Unknown total pages",
  args: { ...smallDataset, rootCount: 6, includeRootTotal: false },
};
export const NarrowColumn: DiscussionStory = {
  name: "Narrow column",
  args: { ...smallDataset, rootCount: 24, replyCount: 2, width: "320" },
};
export const MinimalHeaders: DiscussionStory = {
  name: "Minimal headers",
  args: {
    ...smallDataset,
    replyCount: 2,
    showProviderBadge: false,
    showHandle: false,
    showAuthorBadge: false,
  },
  parameters: {
    docs: {
      description: {
        story: "Provider badges, handles and the Author mark turned off through configuration.",
      },
    },
  },
};
export const ManySortOptions: DiscussionStory = {
  name: "Many sort options",
  args: {
    ...smallDataset,
    rootCount: 6,
    sortOptions: [
      { value: "most-replies", label: "Most replies" },
      { value: "newest", label: "Newest" },
      { value: "oldest", label: "Oldest" },
    ],
  },
};
