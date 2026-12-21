import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CommentFooter } from "@/react/ui/comments/card/CommentFooter";
import { rootComment } from "./fixtures/comments";

afterEach(() => vi.useRealTimers());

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
  expect(document.querySelector("time")).toBeInTheDocument();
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

it("marks up the posting time and gives it in full on hover", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-01T02:00:00.000Z"));

  const { createdAt } = rootComment.comment.timestamps;
  render(<CommentFooter {...props} />);

  const time = screen.getByText("2 hours ago");
  expect(time.tagName).toBe("TIME");
  expect(time).toHaveAttribute("datetime", createdAt);

  expect(time.parentElement).toHaveAttribute(
    "title",
    `Posted at ${new Date(createdAt).toLocaleString("en")}`,
  );
});

it("shows when an edited comment changed, with both times on hover", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-01-02T01:00:00.000Z"));

  const createdAt = "2026-01-01T00:00:00.000Z";
  const updatedAt = "2026-01-02T00:00:00.000Z";
  const comment = { ...rootComment.comment, timestamps: { createdAt, updatedAt } };

  render(<CommentFooter {...props} comment={comment} />);

  const time = screen.getByText("1 hour ago");
  expect(time).toHaveAttribute("datetime", updatedAt);
  expect(time.parentElement).toHaveTextContent("Edited 1 hour ago");

  expect(time.parentElement?.title).toBe(
    `Edited at ${new Date(updatedAt).toLocaleString("en")}\n` +
      `Posted at ${new Date(createdAt).toLocaleString("en")}`,
  );
});
