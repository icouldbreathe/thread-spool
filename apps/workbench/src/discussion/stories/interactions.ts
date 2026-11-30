import { expect, waitFor, within } from "storybook/test";
import { enterText } from "../../storyInput";
import type { PlayContext } from "./shared";

export const submissionError = "Check your input and try again.";
export const rootError = "Something went wrong while loading comments. Please try again.";
export const replyError = "Something went wrong while loading replies. Please try again.";

export async function expectVisibleMessage(context: PlayContext, message: string) {
  const element = await context.canvas.findByText(message);
  await waitFor(() => expect(element).toBeVisible());
}

export async function showSubmissionError(context: PlayContext, message = submissionError) {
  const form = within(await context.canvas.findByRole("form", { name: "Comment form" }));
  const input = form.getByRole("textbox", { name: "Comment text" });
  await enterText(input, "Retry this draft");
  await context.userEvent.click(form.getByRole("button", { name: "Post" }));
  await expectVisibleMessage(context, message);
  await expect(input).toHaveValue("Retry this draft");
}

export async function showRootError(context: PlayContext) {
  await expectVisibleMessage(context, rootError);
}

export async function showReplyError(context: PlayContext, message = replyError) {
  const preview = "Reply 1: open and collapsed branches align with avatars.";
  await expect(await context.canvas.findByText(preview)).toBeVisible();
  await context.userEvent.click(context.canvas.getByRole("button", { name: "Load more replies" }));
  await expectVisibleMessage(context, message);
  await expect(context.canvas.getByText(preview)).toBeVisible();
}

export async function showEditError(context: PlayContext, message: string) {
  await context.userEvent.click(await context.canvas.findByRole("button", { name: "Edit" }));
  const form = within(await context.canvas.findByRole("form", { name: "Edit form" }));
  const input = form.getByRole("textbox");
  await enterText(input, "Edited draft");
  await context.userEvent.click(form.getByRole("button", { name: "Save" }));
  await expectVisibleMessage(context, message);
  await expect(input).toHaveValue("Edited draft");
}

export async function showDeleteError(context: PlayContext, message: string) {
  await context.userEvent.click(await context.canvas.findByRole("button", { name: "Delete" }));
  const form = within(await context.canvas.findByRole("form", { name: "Delete comment" }));
  await context.userEvent.click(form.getByRole("button", { name: "Delete" }));
  await expectVisibleMessage(context, message);
  await expect(context.canvas.getByText("Readable", { exact: false })).toBeVisible();
}
