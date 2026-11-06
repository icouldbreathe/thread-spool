import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import CommentCard from "../../../../packages/thread-spool/src/react/ui/comments/card/CommentCard";
import type { FixtureFailure } from "../fixture/runtime";
import { ComponentFixture } from "./ComponentFixture";
import { withThreadSpoolRoot } from "./withThreadSpoolRoot";

const deleteFailureSetup = { target: "delete", kind: "forbidden" } satisfies FixtureFailure;

type Args = { deleted: boolean; highlighted: boolean; deleteFailure: boolean };
function CardExample({ deleted, highlighted, deleteFailure }: Args) {
  return (
    <ComponentFixture failure={deleteFailure ? deleteFailureSetup : undefined}>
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
  title: "Components/Comments/CommentCard",
  component: CardExample,
  decorators: [withThreadSpoolRoot],
  args: { deleted: false, highlighted: false, deleteFailure: false },
} satisfies Meta<typeof CardExample>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Ordinary: Story = {};
export const Deleted: Story = { args: { deleted: true } };
export const Highlighted: Story = { args: { highlighted: true } };
export const DeleteFailure: Story = {
  args: { deleteFailure: true },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Delete" }));
    await expect(await canvas.findByRole("alert")).toHaveTextContent("You don’t have permission");
  },
};
