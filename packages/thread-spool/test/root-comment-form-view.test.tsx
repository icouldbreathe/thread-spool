import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  RootCommentFormView,
  type RootCommentFormViewProps,
} from "@/react/ui/forms/create/RootCommentFormView";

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
} satisfies RootCommentFormViewProps;

describe("props-only root comment form", () => {
  it("renders without providers and forwards edits/submission without owning input", () => {
    const { rerender } = render(<RootCommentFormView {...props} className="host-form" />);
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
    rerender(<RootCommentFormView {...props} input="Updated by parent" />);
    expect(screen.getByRole("textbox", { name: "Comment text" })).toBe(text);
    expect(text).toHaveValue("Updated by parent");
  });

  it("renders a supplied header without managing authentication", () => {
    render(
      <RootCommentFormView {...props} showGuestName={false} header={<p>Supplied identity</p>} />,
    );
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
    expect(screen.getByRole("form")).toContainElement(screen.getByText("Supplied identity"));
    expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveValue("A draft");
  });
  it("associates guest-name errors with the name input", async () => {
    render(<RootCommentFormView {...props} errorMsg="Enter your name" />);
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
    render(<RootCommentFormView {...props} loading />);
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
    render(<RootCommentFormView {...props} input={input} maxCommentLength={5} />);
    const button = screen.getByRole("button", { name: "Post" });
    if (disabled) expect(button).toBeDisabled();
    else expect(button).toBeEnabled();
  });

  it("keeps a guest name past its limit, marks it and holds the commit until it fits", () => {
    const { rerender } = render(
      <RootCommentFormView {...props} displayName="Alexandria" maxDisplayNameLength={5} />,
    );
    const name = screen.getByRole("textbox", { name: "Name" });
    expect(name).toHaveValue("Alexandria");
    expect(name).toBeInvalid();
    expect(screen.getByText("10/5")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Post" })).toBeDisabled();
    // A signed-in reader has no name field to hold it up.
    rerender(
      <RootCommentFormView
        {...props}
        displayName="Alexandria"
        maxDisplayNameLength={5}
        showGuestName={false}
      />,
    );
    expect(screen.getByRole("button", { name: "Post" })).toBeEnabled();
  });

  it("explains a lock in the bar only once the placeholder is hidden by text", () => {
    const { rerender } = render(<RootCommentFormView {...props} input="" lock="guests-off" />);
    expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveAttribute(
      "placeholder",
      "Sign in to post",
    );
    expect(document.querySelector("[data-status]")).toBeNull();

    rerender(<RootCommentFormView {...props} input="A draft" lock="guests-off" />);
    expect(screen.getByRole("textbox", { name: "Comment text" })).toBeDisabled();
    expect(screen.getByText("Sign in to post")).toHaveAttribute("data-status", "notice");
  });
});
