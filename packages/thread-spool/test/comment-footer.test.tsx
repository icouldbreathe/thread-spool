import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { CommentFooter } from "@/react/ui/comments/card/CommentFooter";
import { rootComment } from "./fixtures/comments";

const props = {
  comment: rootComment.comment,
  formOpen: false,
  canReply: true,
  canEdit: true,
  canDelete: true,
  onReply: vi.fn(),
  onEdit: vi.fn(),
  onDelete: vi.fn(),
};

it("offers permitted actions and none of them while a form is open", () => {
  const { rerender } = render(<CommentFooter {...props} />);
  fireEvent.click(screen.getByRole("button", { name: "Reply" }));
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
  expect(props.onReply).toHaveBeenCalledOnce();
  expect(props.onEdit).toHaveBeenCalledOnce();
  expect(props.onDelete).toHaveBeenCalledOnce();

  rerender(<CommentFooter {...props} canDelete={false} />);
  expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  rerender(<CommentFooter {...props} formOpen />);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.getByTitle(/^Posted at/)).toBeInTheDocument();
});

it("describes each action with the author's name", () => {
  render(
    <>
      <span id="author">Alice</span>
      <CommentFooter {...props} authorNameId="author" />
    </>,
  );
  for (const name of ["Reply", "Edit", "Delete"]) {
    expect(screen.getByRole("button", { name })).toHaveAccessibleDescription("Alice");
  }
});
