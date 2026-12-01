import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ComposerForm, type ComposerFormProps } from "@/react/ui/forms/ComposerForm";

const props = {
  input: "A draft",
  displayName: "Guest",
  showGuestName: true,
  loading: false,
  errorMsg: null,
  maxCommentLength: 1000,
  maxDisplayNameLength: 50,
  onInputChange: vi.fn(),
  onDisplayNameChange: vi.fn(),
  onSubmit: vi.fn((event) => event.preventDefault()),
} satisfies ComposerFormProps;

describe("controlled composer form", () => {
  it("renders without providers and forwards edits/submission without owning input", () => {
    const { rerender } = render(<ComposerForm {...props} className="host-form" />);
    const text = screen.getByRole("textbox", { name: "Comment text" });
    expect(text).toHaveValue("A draft");
    expect(text).toHaveAttribute("placeholder", "Write a comment…");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Guest");
    expect(screen.getByRole("form")).toHaveClass("thread-spool-form", "host-form");
    fireEvent.change(text, { target: { value: "New draft" } });
    expect(props.onInputChange).toHaveBeenCalledWith("New draft");
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Alice" } });
    expect(props.onDisplayNameChange).toHaveBeenCalledWith("Alice");
    fireEvent.submit(screen.getByRole("form"));
    expect(props.onSubmit).toHaveBeenCalledOnce();
    rerender(<ComposerForm {...props} input="Updated by parent" />);
    expect(screen.getByRole("textbox", { name: "Comment text" })).toBe(text);
    expect(text).toHaveValue("Updated by parent");
  });

  it("renders a supplied header without managing authentication", () => {
    render(<ComposerForm {...props} showGuestName={false} header={<p>Supplied identity</p>} />);
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
    expect(screen.getByRole("form")).toContainElement(screen.getByText("Supplied identity"));
    expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveValue("A draft");
  });
  it("associates guest-name errors with the name input", async () => {
    render(<ComposerForm {...props} errorMsg="Enter your name" />);
    expect(await screen.findByRole("alert")).toHaveTextContent("Enter your name");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveAccessibleDescription(
      "Enter your name",
    );
    expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveAccessibleDescription(
      "Enter your name",
    );
    expect(screen.getByRole("button", { name: "Post" })).toBeEnabled();
  });

  it("carries the pending write in the button and disables the fields", () => {
    render(<ComposerForm {...props} loading />);
    expect(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Comment text" })).toBeDisabled();
    expect(screen.getByRole("form", { name: "Comment form" })).toHaveAttribute("aria-busy", "true");
    const button = screen.getByRole("button", { name: "Posting" });
    expect(button).toBeDisabled();
    // The words are the announcement: no neutral message row is left behind.
    expect(screen.queryByRole("status")).toBeNull();
  });

  it.each([
    ["", true],
    ["   ", true],
    ["12345", false],
    ["123456", true],
  ])("gates submission for body %j", (input, disabled) => {
    render(<ComposerForm {...props} input={input} maxCommentLength={5} />);
    const button = screen.getByRole("button", { name: "Post" });
    if (disabled) expect(button).toBeDisabled();
    else expect(button).toBeEnabled();
  });
});
