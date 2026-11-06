import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CommentForm, type CommentFormProps } from "@/react/ui/forms/CommentForm";

const props = {
  input: "A draft",
  displayName: "Guest",
  showGuestName: true,
  loading: false,
  errorMsg: null,
  successMsg: null,
  maxCommentLength: 1000,
  maxDisplayNameLength: 50,
  onInputChange: vi.fn(),
  onDisplayNameChange: vi.fn(),
  onSubmit: vi.fn((event) => event.preventDefault()),
} satisfies CommentFormProps;

describe("controlled comment form", () => {
  it("renders without providers and forwards edits/submission without owning input", () => {
    const { rerender } = render(<CommentForm {...props} className="host-form" />);
    const text = screen.getByRole("textbox", { name: "Comment text" });
    expect(text).toHaveValue("A draft");
    expect(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Guest");
    expect(screen.getByRole("form")).toHaveClass("thread-spool-form", "host-form");
    fireEvent.change(text, { target: { value: "New draft" } });
    expect(props.onInputChange).toHaveBeenCalledWith("New draft");
    fireEvent.change(screen.getByRole("textbox", { name: "Name" }), { target: { value: "Alice" } });
    expect(props.onDisplayNameChange).toHaveBeenCalledWith("Alice");
    fireEvent.submit(screen.getByRole("form"));
    expect(props.onSubmit).toHaveBeenCalledOnce();
    rerender(<CommentForm {...props} input="Updated by parent" />);
    expect(screen.getByRole("textbox", { name: "Comment text" })).toBe(text);
    expect(text).toHaveValue("Updated by parent");
  });

  it("renders a supplied header without managing authentication", () => {
    render(<CommentForm {...props} showGuestName={false} header={<p>Supplied identity</p>} />);
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
    expect(screen.getByRole("form")).toContainElement(screen.getByText("Supplied identity"));
    expect(screen.getByRole("textbox", { name: "Comment text" })).toHaveValue("A draft");
  });
});
