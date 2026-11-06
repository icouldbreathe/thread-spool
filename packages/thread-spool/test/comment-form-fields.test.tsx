import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { GuestNameField } from "@/react/ui/forms/GuestNameField";
import { CommentTextField } from "@/react/ui/forms/CommentTextField";

it("keeps exact-limit text valid and combines count and status descriptions locally", () => {
  const onValueChange = vi.fn();
  render(
    <>
      <CommentTextField
        id="main-text"
        label="Comment text"
        value="12345"
        maxLength={5}
        showCount
        describedBy="main-status"
        onValueChange={onValueChange}
      />
      <p id="main-status">Ready</p>
      <CommentTextField
        id="reply-text"
        label="Reply"
        value="reply"
        maxLength={5}
        describedBy="reply-status"
        onValueChange={onValueChange}
      />
      <p id="reply-status">Reply ready</p>
    </>,
  );
  const main = screen.getByRole("textbox", { name: "Comment text" });
  const reply = screen.getByRole("textbox", { name: "Reply" });
  expect(main).not.toHaveAttribute("aria-invalid", "true");
  expect(main).toHaveAccessibleDescription("Ready 5/5");
  expect(reply).toHaveAccessibleDescription("Reply ready");
  expect(main.id).not.toBe(reply.id);
  fireEvent.change(reply, { target: { value: "new" } });
  expect(onValueChange).toHaveBeenCalledWith("new");
});

it("shows an optional guest-name count without declaring a valid maximum invalid", () => {
  const { rerender } = render(
    <GuestNameField id="guest" value="Alice" maxLength={5} showCount onValueChange={vi.fn()} />,
  );
  expect(screen.getByRole("textbox", { name: "Name" })).toHaveAccessibleDescription("5/5");
  expect(screen.getByRole("textbox", { name: "Name" })).not.toHaveAttribute("aria-invalid", "true");
  rerender(<GuestNameField id="guest" value="Alice" maxLength={5} onValueChange={vi.fn()} />);
  expect(screen.queryByText("5/5")).toBeNull();
  expect(screen.getByRole("textbox", { name: "Name" })).not.toHaveAttribute("aria-describedby");
});
