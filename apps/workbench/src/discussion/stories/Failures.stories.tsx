import { expect, waitFor, within } from "storybook/test";
import { discussionMeta, smallDataset, type DiscussionStory } from "./shared";
import {
  showSubmissionError,
  showRootError,
  showReplyError,
  showDeleteError,
  submissionError,
  rootError,
  replyError,
} from "./interactions";

/**
 * A failed request. Loading comments and Viewer policy stop at the failure, so you can inspect
 * the state and retry by hand. Reload the story to restore its setup. Each retry flow fails
 * once and recovers: the play function brings up the error, checks that what the reader had
 * is kept, such as a draft or the replies already shown, then retries and checks that the
 * error clears.
 */
export default {
  ...discussionMeta,
  title: "Discussion/Failures",
  args: { ...discussionMeta.args, ...smallDataset },
};

export const LoadingComments: DiscussionStory = {
  name: "Loading comments",
  args: { initialFailure: { target: "getRootComments", kind: "default" } },
  play: async (context) => {
    await showRootError(context);
  },
};

/**
 * Reading the viewer policy fails. The failure is reported once, however many cards there
 * are, and the cards show no Edit or Delete.
 */
export const ViewerPolicy: DiscussionStory = {
  name: "Viewer policy",
  args: {
    rootCount: 3,
    commentsPerPage: 3,
    initialFailure: {
      target: "getViewerCommentPolicy",
      kind: "forbidden",
    },
  },
};

export const SubmissionRetry: DiscussionStory = {
  name: "Submission retry",
  args: { initialFailure: { target: "create", kind: "default" } },
  play: async (context) => {
    await context.step("Submit a draft and preserve it after failure", () =>
      showSubmissionError(context),
    );
    await context.step("Retry the preserved draft", async () => {
      const form = within(context.canvas.getByRole("form", { name: "Comment form" }));
      await context.userEvent.click(form.getByRole("button", { name: "Post" }));
      await expect(
        await context.canvas.findByText("Retry this draft", { selector: "p" }),
      ).toBeVisible();
      await waitFor(() =>
        expect(form.getByRole("textbox", { name: "Comment text" })).toHaveValue(""),
      );
      await expect(form.queryByText(submissionError)).not.toBeInTheDocument();
    });
  },
};
export const CommentLoadingRetry: DiscussionStory = {
  name: "Comment loading retry",
  args: { initialFailure: { target: "getRootComments", kind: "default" } },
  play: async (context) => {
    await context.step("Show the failed comment read", () => showRootError(context));
    await context.step("Retry loading comments", async () => {
      await context.userEvent.click(
        context.canvas.getByRole("button", { name: /Try again|Retry/i }),
      );
      await expect(await context.canvas.findByText("Readable", { exact: false })).toBeVisible();
      await expect(context.canvas.queryByText(rootError)).not.toBeInTheDocument();
    });
  },
};
export const ReplyLoadingRetry: DiscussionStory = {
  name: "Reply loading retry",
  args: { replyCount: 8, initialFailure: { target: "getReplies", kind: "default" } },
  play: async (context) => {
    await context.step("Keep the preview when loading more replies fails", () =>
      showReplyError(context),
    );
    await context.step("Retry loading replies", async () => {
      await context.userEvent.click(context.canvas.getByRole("button", { name: "Try again" }));
      await expect(
        await context.canvas.findByText("Reply 4: open and collapsed branches align with avatars."),
      ).toBeVisible();
      await expect(context.canvas.queryByText(replyError)).not.toBeInTheDocument();
    });
  },
};
export const DeletionRetry: DiscussionStory = {
  name: "Deletion retry",
  args: { initialFailure: { target: "delete", kind: "unavailable" } },
  play: async (context) => {
    const message = "We couldn’t confirm that the request completed.";
    await context.step("Keep the comment when deleting fails", () =>
      showDeleteError(context, message),
    );
    await context.step("Retry from the confirmation", async () => {
      const form = within(context.canvas.getByRole("form", { name: "Delete comment" }));
      await context.userEvent.click(form.getByRole("button", { name: "Delete" }));
      await expect(
        await context.canvas.findByText("No comments yet.", { exact: false }),
      ).toBeVisible();
      await expect(context.canvas.queryByText(message)).not.toBeInTheDocument();
    });
  },
};
