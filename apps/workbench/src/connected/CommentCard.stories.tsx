import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import CommentCard from "@/react/ui/comments/card/CommentCard";
import { ComponentFixture } from "./ComponentFixture";
import { withThreadSpoolRoot } from "../components/withThreadSpoolRoot";

type Args = { deleted: boolean; highlighted: boolean };
function CardExample({ deleted, highlighted }: Args) {
  return (
    // The discussion owner's own comment, so Edit and Delete show, with no replies to keep it.
    <ComponentFixture seed={{ dataset: "realistic", thread: "author-note" }}>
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
  component: CardExample,
  decorators: [withThreadSpoolRoot],
  args: { deleted: false, highlighted: false },
} satisfies Meta<typeof CardExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Ordinary: Story = {};
export const Deleted: Story = { args: { deleted: true } };
export const Highlighted: Story = { args: { highlighted: true } };
/** Opens one of the card's forms, so it can be seen where it appears in the card. */
function openForm(action: "Reply" | "Edit" | "Delete", form: string): Story["play"] {
  return async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: action }));
    await expect(await canvas.findByRole("form", { name: form })).toBeVisible();
  };
}

export const ReplyFormOpen: Story = { name: "Reply form", play: openForm("Reply", "Reply form") };
export const EditFormOpen: Story = { name: "Edit form", play: openForm("Edit", "Edit form") };
export const DeleteConfirmation: Story = {
  name: "Delete confirmation",
  play: openForm("Delete", "Delete comment"),
};
