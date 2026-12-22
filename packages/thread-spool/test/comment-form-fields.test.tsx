import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { GuestNameField } from "@/react/ui/forms/controls/GuestNameField";
import { BodyField } from "@/react/ui/forms/controls/BodyField";

it("keeps body field descriptions local", () => {
  const onValueChange = vi.fn();
  render(
    <>
      <BodyField
        id="main-text"
        label="Comment text"
        value="12345"
        describedBy="main-status"
        onValueChange={onValueChange}
      />
      <p id="main-status">Ready</p>
      <BodyField
        id="reply-text"
        label="Reply"
        value="reply"
        describedBy="reply-status"
        onValueChange={onValueChange}
      />
      <p id="reply-status">Reply ready</p>
    </>,
  );

  const main = screen.getByRole("textbox", { name: "Comment text" });
  const reply = screen.getByRole("textbox", { name: "Reply" });

  expect(main).not.toHaveAttribute("maxlength");
  expect(main).toHaveAccessibleDescription("Ready");
  expect(screen.queryByText("5/5")).toBeNull();
  expect(reply).toHaveAccessibleDescription("Reply ready");
  expect(main.id).not.toBe(reply.id);

  fireEvent.change(reply, { target: { value: "new" } });
  expect(onValueChange).toHaveBeenCalledWith("new");
});

it("shows an optional guest-name count and leaves the configured maximum to the form", () => {
  const { rerender } = render(
    <GuestNameField id="guest" value="Alice" maxLength={5} showCount onValueChange={vi.fn()} />,
  );
  expect(screen.getByRole("textbox", { name: "Name" })).toHaveAccessibleDescription("5/5");
  // The limit is marked, not enforced by the browser, so a longer name is kept.
  expect(screen.getByRole("textbox", { name: "Name" })).not.toHaveAttribute("maxlength");

  rerender(<GuestNameField id="guest" value="Alice" maxLength={5} onValueChange={vi.fn()} />);
  expect(screen.queryByText("5/5")).toBeNull();
  expect(screen.getByRole("textbox", { name: "Name" })).not.toHaveAttribute("aria-describedby");
});
