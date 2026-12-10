import preview from "#.storybook/preview";
import { expect, waitFor } from "storybook/test";
import { discussionMeta, type DiscussionTypes, smallDataset } from "./shared";

const meta = preview.type<DiscussionTypes>().meta({
  ...discussionMeta,
  title: "Pages/States",
  // The play functions check these states in the story tests. The sidebar keeps them out: the
  // Playground reaches the same states through its controls.
  tags: ["!dev"],
  args: { ...discussionMeta.args, ...smallDataset },
});

const crashMessage = "We couldn’t display the discussion. Please try again.";

/** Generated data with no root comments. */
export const Empty = meta.story({
  args: { rootCount: 0 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No comments yet.", { exact: false })).toBeVisible();
  },
});

/** A locked discussion shuts the comment form and offers no Reply. */
export const Locked = meta.story({
  args: { locked: true },
  play: async ({ canvas }) => {
    const input = await canvas.findByRole("textbox", { name: "Comment text" });
    await expect(input).toBeDisabled();
    await expect(input).toHaveAttribute("placeholder", "This discussion is locked");
    await expect((await canvas.findAllByRole("button", { name: "Delete" }))[0]).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Reply" })).toBeNull();
  },
});

/** Requests stay pending, and Reset data does not end the wait. */
export const PersistentLoading = meta.story({
  name: "Persistent loading",
  args: { holdRequests: true },
  play: async ({ canvas, canvasElement, userEvent }) => {
    const loading = () => canvasElement.querySelector('[role="status"][data-loading="true"]');
    await waitFor(() => expect(loading()).toBeVisible());
    await expect(canvasElement.querySelector(".thread-spool-comment")).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Reset data" }));
    await waitFor(() => expect(loading()).toBeVisible());
  },
});

/** A host component throws while rendering, and Try again meets the same crash. */
export const CrashedBoundary = meta.story({
  name: "Crashed boundary",
  args: { crashOnRender: true },
  play: async ({ canvas, userEvent }) => {
    await expect(await canvas.findByText(crashMessage, { exact: true })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(await canvas.findByText(crashMessage, { exact: true })).toBeVisible();
  },
});

/**
 * Reset data disconnects a write that is still waiting: the request delay is long enough that
 * the post is still pending when the fixture is rebuilt, and its comment never appears.
 */
export const ResetDuringWrite = meta.story({
  name: "Reset during write",
  args: { delayMs: 5000 },
  play: async ({ canvas, userEvent }) => {
    const input = await canvas.findByRole("textbox", { name: "Comment text" });
    await userEvent.type(input, "Old delayed write");
    await userEvent.click(canvas.getByRole("button", { name: "Post" }));
    await userEvent.click(canvas.getByRole("button", { name: "Reset data" }));
    const fresh = await canvas.findByRole("textbox", { name: "Comment text" });
    await expect(canvas.queryByText("Old delayed write", { exact: true })).not.toBeInTheDocument();
    await expect(fresh).toHaveValue("");
  },
});
