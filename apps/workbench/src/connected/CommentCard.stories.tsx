import preview from "#.storybook/preview";
import type { StoryContext } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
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
                  view: {
                    tombstone: { id: view.comment.id, parentId: view.comment.parentId },
                    directReplyCount: 0,
                  },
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
const meta = preview.meta({
  component: CardExample,
  decorators: [withThreadSpoolRoot],
  args: { deleted: false, highlighted: false },
});
export const Ordinary = meta.story();
export const Deleted = meta.story({ args: { deleted: true } });
export const Highlighted = meta.story({ args: { highlighted: true } });
/** Opens one of the card's forms, so it can be seen where it appears in the card. */
function openForm(action: "Reply" | "Edit" | "Delete", form: string) {
  return async ({ canvas, userEvent }: StoryContext) => {
    await userEvent.click(await canvas.findByRole("button", { name: action }));
    await expect(await canvas.findByRole("form", { name: form })).toBeVisible();
  };
}

export const ReplyFormOpen = meta.story({
  name: "Reply form",
  play: openForm("Reply", "Reply form"),
});
export const EditFormOpen = meta.story({ name: "Edit form", play: openForm("Edit", "Edit form") });
export const DeleteConfirmation = meta.story({
  name: "Delete confirmation",
  play: openForm("Delete", "Delete comment"),
});

/** The only comment in the fixture goes, and the card gives way to the fixture's empty state. */
export const LastCommentDeleted = meta.story({
  name: "Last comment deleted",
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Delete" }));
    const form = within(await canvas.findByRole("form", { name: "Delete comment" }));
    await userEvent.click(form.getByRole("button", { name: "Delete" }));
    await expect(await canvas.findByText("No comments in fixture.", { exact: true })).toBeVisible();
    await expect(canvas.queryByText("Loading fixture…", { exact: true })).not.toBeInTheDocument();
  },
});
