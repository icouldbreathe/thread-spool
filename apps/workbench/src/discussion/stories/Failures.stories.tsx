import preview from "#.storybook/preview";
import { expect, spyOn, waitFor, within, type Mock } from "storybook/test";
import { discussionMeta, type DiscussionTypes, smallDataset } from "./shared";
import {
  showSubmissionError,
  showRootError,
  showReplyError,
  showDeleteError,
  submissionError,
  rootError,
  replyError,
} from "./interactions";

const meta = preview.type<DiscussionTypes>().meta({
  ...discussionMeta,
  title: "Pages/Failures",
  args: { ...discussionMeta.args, ...smallDataset },
  parameters: {
    docs: {
      description: {
        component:
          "A failed request. Loading comments and Viewer policy stop at the failure, so you can inspect the state and retry by hand. Reload the story to restore its setup. Each retry flow fails once and recovers: the play function brings up the error, checks that what the reader had is kept, such as a draft or the replies already shown, then retries and checks that the error clears.",
      },
    },
  },
});

let consoleError: Mock<typeof console.error>;

export const LoadingComments = meta.story({
  name: "Loading comments",
  args: { initialFailure: "loadingComments" },
  play: async (context) => {
    await showRootError(context);
  },
});

/**
 * Reading the viewer policy fails. The failure is reported once, however many cards there
 * are, and the cards show no Edit or Delete.
 */
export const ViewerPolicy = meta.story({
  name: "Viewer policy",
  args: {
    rootCount: 3,
    commentsPerPage: 3,
    initialFailure: "viewerPolicy",
  },
  // The failure is reported while the story renders, before its play function starts, so the
  // spy has to be in place by then. Storybook restores it after the story.
  beforeEach: () => {
    consoleError = spyOn(console, "error");
  },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const reported = () =>
      consoleError.mock.calls.filter(([message]) =>
        String(message).startsWith("Failed to load viewer policy:"),
      );
    const cards = () => canvasElement.querySelectorAll(".thread-spool-comment");
    const noOwnerActions = async () => {
      await expect(canvas.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
      await expect(canvas.queryByRole("button", { name: "Delete" })).not.toBeInTheDocument();
      await expect(canvas.queryByRole("button", { name: "Try again" })).not.toBeInTheDocument();
    };
    await waitFor(() => expect(cards()).toHaveLength(3));
    await waitFor(() => expect(reported()).toHaveLength(1));
    await noOwnerActions();
    // Reset data builds the fixture again, which arms the failure again.
    await userEvent.click(canvas.getByRole("button", { name: "Reset data" }));
    await waitFor(() => expect(cards()).toHaveLength(3));
    await waitFor(() => expect(reported()).toHaveLength(2));
    await noOwnerActions();
  },
});

export const SubmissionRetry = meta.story({
  name: "Submission retry",
  args: { initialFailure: "posting" },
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
});
export const CommentLoadingRetry = meta.story({
  name: "Comment loading retry",
  args: { initialFailure: "loadingComments" },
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
});
export const ReplyLoadingRetry = meta.story({
  name: "Reply loading retry",
  args: { replyCount: 8, initialFailure: "loadingReplies" },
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
});
export const DeletionRetry = meta.story({
  name: "Deletion retry",
  args: { initialFailure: "deleting" },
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
});
