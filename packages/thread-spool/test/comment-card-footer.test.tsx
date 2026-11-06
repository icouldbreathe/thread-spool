import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CommentCardFooter } from "@/react/ui/comments/card/CommentCardFooter";
import { rootComment } from "./fixtures/comments";

it("offers permitted action events and suppresses only the current action", () => {
  const onReply = vi.fn();
  const onEdit = vi.fn();
  const props = {
    comment: rootComment.comment,
    canReply: true,
    canEdit: true,
    canDelete: true,
    onReply,
    onEdit,
    onDelete: vi.fn(),
  };
  const { rerender } = render(<CommentCardFooter {...props} action={null} />);
  fireEvent.click(screen.getByRole("button", { name: "Reply" }));
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  expect(onReply).toHaveBeenCalledOnce();
  expect(onEdit).toHaveBeenCalledOnce();
  rerender(<CommentCardFooter {...props} action="reply" />);
  expect(screen.queryByRole("button", { name: "Reply" })).toBeNull();
  expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled();
  rerender(<CommentCardFooter {...props} action="edit" canDelete={false} />);
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  expect(screen.getByRole("button", { name: "Reply" })).toBeEnabled();
});

it("prevents another deletion while the first is pending", () => {
  const onDelete = vi.fn();
  render(
    <CommentCardFooter
      comment={rootComment.comment}
      action={null}
      canReply={false}
      canEdit={false}
      canDelete
      onReply={vi.fn()}
      onEdit={vi.fn()}
      onDelete={onDelete}
      isDeleting
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Deleting..." }));
  expect(onDelete).not.toHaveBeenCalled();
});
