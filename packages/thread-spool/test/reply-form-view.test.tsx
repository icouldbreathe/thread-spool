import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ReplyFormView, type ReplyFormViewProps } from "@/react/ui/forms/create/ReplyFormView";

const props = {
  input: "A reply",
  displayName: "Guest",
  showGuestName: true,
  loading: false,
  errorMsg: null,
  maxCommentLength: 1000,
  maxDisplayNameLength: 50,
  onInputChange: vi.fn(),
  onDisplayNameChange: vi.fn(),
  onSubmit: vi.fn((event) => event.preventDefault()),
  onCancel: vi.fn(),
} satisfies ReplyFormViewProps;

describe("props-only reply form", () => {
  it("holds the reply while a guest name is past its limit", () => {
    const { rerender } = render(
      <ReplyFormView {...props} displayName="Alexandria" maxDisplayNameLength={5} />,
    );
    expect(screen.getByRole("button", { name: "Reply" })).toBeDisabled();

    rerender(<ReplyFormView {...props} displayName="Alex" maxDisplayNameLength={5} />);
    expect(screen.getByRole("button", { name: "Reply" })).toBeEnabled();
  });

  it("renders without providers and forwards edits, submission and cancelling", () => {
    render(<ReplyFormView {...props} className="host-form" />);

    const form = screen.getByRole("form", { name: "Reply form" });
    expect(form).toHaveClass("thread-spool-form", "host-form");

    const text = screen.getByRole("textbox", { name: "Reply" });
    expect(text).toHaveValue("A reply");
    expect(text).toHaveAttribute("placeholder", "Write a reply…");
    expect(text).toHaveFocus();

    fireEvent.change(text, { target: { value: "New reply" } });
    expect(props.onInputChange).toHaveBeenCalledWith("New reply");

    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Alice" } });
    expect(props.onDisplayNameChange).toHaveBeenCalledWith("Alice");

    fireEvent.submit(form);
    expect(props.onSubmit).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(props.onCancel).toHaveBeenCalledOnce();
  });

  it("asks a guest for a name the browser can fill in", () => {
    render(<ReplyFormView {...props} />);

    const name = screen.getByRole("textbox", { name: "Name" });
    expect(name).toHaveValue("Guest");
    expect(name).toHaveAttribute("placeholder", "Name");
    expect(name).toHaveAttribute("autocomplete", "name");
    expect(name).toBeEnabled();
  });

  it("shows no name field for a signed-in reader", () => {
    render(<ReplyFormView {...props} showGuestName={false} />);
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
  });

  it("locks the form and asks for a sign-in when guests cannot post", () => {
    render(<ReplyFormView {...props} input="draft" lock="guests-off" />);
    expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();

    const reply = screen.getByRole("textbox", { name: "Reply" });
    expect(reply).toBeDisabled();
    expect(reply).toHaveAttribute("placeholder", "Sign in to post");
    expect(screen.getByRole("button", { name: "Reply" })).toBeDisabled();
  });

  it("carries the pending write in the button and disables the fields", () => {
    render(<ReplyFormView {...props} loading />);
    expect(screen.getByRole("form", { name: "Reply form" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("textbox", { name: "Reply" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Replying" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });

  it.each([
    ["", true],
    ["   ", true],
    ["12345", false],
    ["123456", true],
  ])("gates submission for body %j", (input, disabled) => {
    render(<ReplyFormView {...props} input={input} maxCommentLength={5} />);
    const button = screen.getByRole("button", { name: "Reply" });
    if (disabled) expect(button).toBeDisabled();
    else expect(button).toBeEnabled();
  });

  it("cancels on Escape only while nothing has been written", () => {
    const { rerender } = render(<ReplyFormView {...props} input="" displayName="" />);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Reply" }), { key: "Escape" });
    expect(props.onCancel).toHaveBeenCalledOnce();

    // A name typed by a guest is work at stake; a signed-in reader has none.
    rerender(<ReplyFormView {...props} input="" displayName="Alice" />);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Reply" }), { key: "Escape" });
    expect(props.onCancel).toHaveBeenCalledOnce();

    rerender(<ReplyFormView {...props} input="" displayName="Alice" showGuestName={false} />);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Reply" }), { key: "Escape" });
    expect(props.onCancel).toHaveBeenCalledTimes(2);
  });
});
