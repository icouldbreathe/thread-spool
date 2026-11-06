import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  CommentComposerView,
  type CommentComposerViewProps,
} from "@/react/ui/forms/CommentComposerView";

const props = {
  input: "A draft",
  displayName: "Guest",
  viewer: null,
  loading: false,
  errorMsg: null,
  successMsg: null,
  maxCommentLength: 1000,
  maxDisplayNameLength: 50,
  onInputChange: vi.fn(),
  onDisplayNameChange: vi.fn(),
  onSubmit: vi.fn((event) => event.preventDefault()),
} satisfies CommentComposerViewProps;

describe("controlled comment composer", () => {
  it("renders without providers and forwards edits/submission without owning input", () => {
    const { rerender } = render(<CommentComposerView {...props} className="host-form" />);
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
    rerender(<CommentComposerView {...props} input="Updated by parent" />);
    expect(screen.getByRole("textbox", { name: "Comment text" })).toBe(text);
    expect(text).toHaveValue("Updated by parent");
  });

  it("uses supplied viewer and sign-out event instead of a guest field", () => {
    const onSignOut = vi.fn();
    render(
      <CommentComposerView {...props} viewer={{ displayName: "Alice" }} onSignOut={onSignOut} />,
    );
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
    expect(screen.getByText("Alice")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onSignOut).toHaveBeenCalledOnce();
  });
});
