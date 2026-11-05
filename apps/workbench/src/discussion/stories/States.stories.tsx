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
