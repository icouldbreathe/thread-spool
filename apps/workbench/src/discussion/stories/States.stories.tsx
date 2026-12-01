import { discussionMeta, smallDataset, type DiscussionStory } from "./shared";

/** An empty, loading or crashed discussion, and a narrow column. */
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

export const NarrowColumn: DiscussionStory = {
  name: "Narrow column",
  args: { ...smallDataset, rootCount: 24, replyCount: 2, width: "320" },
};
