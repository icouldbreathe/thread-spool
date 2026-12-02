import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import CommentCard from "@/react/ui/comments/card/CommentCard";
import type { FixtureFailure } from "../../fixture/runtime";
import { ComponentFixture } from "../ComponentFixture";
import { withThreadSpoolRoot } from "../withThreadSpoolRoot";

const deleteFailureSetup = { target: "delete", kind: "forbidden" } satisfies FixtureFailure;

type Args = {
  deleted: boolean;
  highlighted: boolean;
  deleteFailure: boolean;
  writeDelayMs?: number;
};
function CardExample({ deleted, highlighted, deleteFailure, writeDelayMs }: Args) {
  return (
    <ComponentFixture
      failure={deleteFailure ? deleteFailureSetup : undefined}
      writeDelayMs={writeDelayMs}
    >
      {(view) => (
        <CommentCard
          node={
            deleted
              ? {
                  kind: "tombstone",
                  id: view.comment.id,
                  parentId: view.comment.parentId,
                  directReplyCount: 0,
                  replies: null,
                }
              : { kind: "comment", view, replies: null }
          }
          isHighlighted={highlighted}
        />
      )}
    </ComponentFixture>
  );
}
const meta = {
  tags: ["connected"],
  component: CardExample,
  decorators: [withThreadSpoolRoot],
  args: { deleted: false, highlighted: false, deleteFailure: false },
} satisfies Meta<typeof CardExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Ordinary: Story = {};
export const Deleted: Story = { args: { deleted: true } };
export const Highlighted: Story = { args: { highlighted: true } };
/** Opens the confirmation and returns queries scoped to it. */
async function askToDelete({ canvas, userEvent }: Parameters<NonNullable<Story["play"]>>[0]) {
  await userEvent.click(await canvas.findByRole("button", { name: "Delete" }));
  return within(await canvas.findByRole("form", { name: "Delete comment" }));
}

export const ConfirmDelete: Story = {
  name: "Confirm delete",
  play: async (context) => {
    const form = await askToDelete(context);
    await expect(form.getByRole("button", { name: "Cancel" })).toHaveFocus();
  },
};
export const DeleteCancellation: Story = {
  name: "Delete cancellation",
  play: async (context) => {
    const form = await askToDelete(context);
    await context.userEvent.click(form.getByRole("button", { name: "Cancel" }));
    await expect(context.canvas.getByRole("button", { name: "Delete" })).toHaveFocus();
  },
};
export const DeletePending: Story = {
  name: "Delete pending",
  args: { writeDelayMs: 30000 },
  play: async (context) => {
    const form = await askToDelete(context);
    await context.userEvent.click(form.getByRole("button", { name: "Delete" }));
    await expect(form.getByRole("button", { name: "Deleting" })).toBeDisabled();
  },
};
export const DeleteFailure: Story = {
  name: "Delete failure",
  args: { deleteFailure: true },
  play: async (context) => {
    const form = await askToDelete(context);
    await context.userEvent.click(form.getByRole("button", { name: "Delete" }));
    await expect(await form.findByRole("alert")).toHaveTextContent("You don’t have permission");
  },
};
export const DeleteCompletion: Story = {
  name: "Delete completion",
  play: async (context) => {
    const form = await askToDelete(context);
    await context.userEvent.click(form.getByRole("button", { name: "Delete" }));
    await expect(
      await context.canvas.findByText("No comments in fixture.", {}, { timeout: 3000 }),
    ).toBeVisible();
  },
};
