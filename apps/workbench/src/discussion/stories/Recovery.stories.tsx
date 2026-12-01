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
 * Each story fails once and recovers: the play function brings up the error, checks that what
 * the reader had is kept, such as a draft or the replies already shown, then retries and
 * checks that the error clears.
 */
export default { ...discussionMeta, title: "Discussion/Recovery" };
export const SubmissionRetry: DiscussionStory = {
  name: "Submission retry",
  args: { ...smallDataset, initialFailure: { target: "create", kind: "default" } },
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
  args: { ...smallDataset, initialFailure: { target: "getRootComments", kind: "default" } },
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
  args: {
    ...smallDataset,
    replyCount: 8,
    initialFailure: { target: "getReplies", kind: "default" },
  },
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
  args: { ...smallDataset, initialFailure: { target: "delete", kind: "unavailable" } },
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
