import { discussionMeta, smallDataset, type DiscussionStory } from "./shared";
import {
  showSubmissionError,
  showRootError,
  showReplyError,
  showEditError,
  showDeleteError,
} from "./interactions";

export default {
  ...discussionMeta,
  title: "Discussion/Errors",
  args: { ...discussionMeta.args, ...smallDataset },
  parameters: {
    docs: {
      description: {
        component:
          "Each play function stops at the error. Inspect the state, then retry manually. Reload the story to restore its setup.",
      },
    },
  },
};
export const LoadingComments: DiscussionStory = {
  name: "Loading comments",
  args: { initialFailure: { target: "getRootComments", kind: "default" } },
  play: async (context) => {
    await showRootError(context);
  },
};
export const LoadingReplies: DiscussionStory = {
  name: "Loading replies",
  args: { replyCount: 8, initialFailure: { target: "getReplies", kind: "default" } },
  play: async (context) => {
    await showReplyError(context);
  },
};
export const Submitting: DiscussionStory = {
  args: { initialFailure: { target: "create", kind: "invalid-input" } },
  play: async (context) => {
    await showSubmissionError(context);
  },
};
export const Editing: DiscussionStory = {
  args: { initialFailure: { target: "update", kind: "forbidden" } },
  play: async (context) => {
    await showEditError(context, "You don’t have permission to do that.");
  },
};
export const Deleting: DiscussionStory = {
  args: { initialFailure: { target: "delete", kind: "unavailable" } },
  play: async (context) => {
    await showDeleteError(context, "We couldn’t confirm that the request completed.");
  },
};
export const SignInRequired: DiscussionStory = {
  name: "Sign-in required",
  args: { initialFailure: { target: "create", kind: "unauthenticated" } },
  play: async (context) => {
    await showSubmissionError(context, "Please sign in to continue.");
  },
};
export const RateLimitedSubmission: DiscussionStory = {
  name: "Rate-limited submission",
  args: { initialFailure: { target: "create", kind: "rate-limited" } },
  play: async (context) => {
    await showSubmissionError(context, "Too many requests. Please wait before trying again.");
  },
};
export const MissingComment: DiscussionStory = {
  name: "Missing comment",
  args: { initialFailure: { target: "update", kind: "not-found" } },
  play: async (context) => {
    await showEditError(context, "The requested comment or discussion couldn’t be found.");
  },
};
export const CustomMessage: DiscussionStory = {
  name: "Custom message",
  args: {
    initialFailure: {
      target: "create",
      kind: "invalid-input",
      userMessage: "Choose a different display name before posting.",
    },
  },
  play: async (context) => {
    await showSubmissionError(context, "Choose a different display name before posting.");
  },
};
export const UnknownError: DiscussionStory = {
  name: "Unknown error",
  args: { initialFailure: { target: "create", kind: "unknown" } },
  play: async (context) => {
    await showSubmissionError(
      context,
      "Something went wrong while posting. Check the discussion before trying again.",
    );
  },
};

export const ViewerPolicy: DiscussionStory = {
  args: {
    rootCount: 3,
    commentsPerPage: 3,
    initialFailure: {
      target: "getViewerCommentPolicy",
      kind: "forbidden",
    },
  },
};
