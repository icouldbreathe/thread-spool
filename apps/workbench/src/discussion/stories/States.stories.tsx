import preview from "#.storybook/preview";
import { expect, waitFor } from "storybook/test";
import { discussionMeta, type DiscussionTypes, smallDataset } from "./shared";

const meta = preview.type<DiscussionTypes>().meta({
  ...discussionMeta,
  title: "Pages/States",
  // Checked by their play functions in the story tests. Hidden from the sidebar, because the
  // Playground reaches the same states.
  tags: ["!dev"],
  args: { ...discussionMeta.args, ...smallDataset },
});

const discussionCrash = "We couldn’t display the discussion. Please try again.";
const commentCrash = "This comment couldn’t be displayed.";

export const Empty = meta.story({
  args: { rootCount: 0 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("No comments yet.", { exact: false })).toBeVisible();
  },
});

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

/**
 * The host's comment content throws while rendering. Each comment shows its own box, and the rest
 * of the discussion keeps working.
 */
export const CrashedComments = meta.story({
  name: "Crashed comments",
  args: { crashOnRender: true },
  play: async ({ canvas }) => {
    await expect((await canvas.findAllByText(commentCrash, { exact: true }))[0]).toBeVisible();
    await expect(canvas.getByRole("textbox", { name: "Comment text" })).toBeEnabled();
    await expect(canvas.queryByText(discussionCrash, { exact: true })).toBeNull();
  },
});

/** Reset data disconnects a write that is still waiting, so its comment never appears. */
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
