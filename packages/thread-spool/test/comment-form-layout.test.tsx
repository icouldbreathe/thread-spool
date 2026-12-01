import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CommentFormLayout, type CommentFormLayoutProps } from "@/react/ui/forms/CommentFormLayout";

const props = {
  label: "Test form",
  bodyLabel: "Body",
  body: "Hello",
  onBodyChange: vi.fn(),
  maxCommentLength: 10,
  loading: false,
  errorMsg: null,
  onSubmit: vi.fn((event) => event.preventDefault()),
  actions: <button type="submit">Commit</button>,
} satisfies CommentFormLayoutProps;

describe("comment form layout", () => {
  it("renders the count, status and commit slot in one bar without providers", () => {
    render(<CommentFormLayout {...props} errorMsg="Something failed" />);
    const form = screen.getByRole("form", { name: "Test form" });
    expect(form).toHaveClass("thread-spool-form");
    expect(screen.queryByText("5/10")).toBeNull();
    expect(screen.getByRole("button", { name: "Commit" })).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Body" })).toHaveAccessibleDescription(
      "Something failed",
    );
    fireEvent.submit(form);
    expect(props.onSubmit).toHaveBeenCalledOnce();
  });

  it("shows the count once the text nears its limit", () => {
    render(<CommentFormLayout {...props} body="01234567" />);
    expect(screen.getByText("8/10")).toHaveAttribute("data-limit", "false");
    expect(screen.getByRole("textbox", { name: "Body" })).toHaveAccessibleDescription(/^\s*8\/10$/);
  });

  it("keeps text past the limit and marks it instead of cutting it", () => {
    render(<CommentFormLayout {...props} body="0123456789" />);
    expect(screen.getByText("10/10")).toHaveAttribute("data-limit", "false");
    expect(screen.getByRole("textbox", { name: "Body" })).not.toHaveAttribute("maxlength");
    expect(screen.getByRole("textbox", { name: "Body" })).not.toHaveAttribute("aria-invalid");
    cleanup();
    render(<CommentFormLayout {...props} body="0123456789 and more" />);
    expect(screen.getByRole("textbox", { name: "Body" })).toHaveValue("0123456789 and more");
    expect(screen.getByRole("textbox", { name: "Body" })).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("19/10")).toHaveAttribute("data-limit", "true");
  });

  it("rests without Cancel when there is nothing to dismiss", () => {
    render(<CommentFormLayout {...props} />);
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
    expect(screen.getByRole("form")).not.toHaveAttribute("data-dismissible");
  });

  it("is dismissible through Cancel, and through Escape when nothing would be lost", () => {
    const onCancel = vi.fn();
    render(<CommentFormLayout {...props} onCancel={onCancel} pristine />);
    expect(screen.getByRole("form")).toHaveAttribute("data-dismissible");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Body" }), { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(2);
  });

  it("takes the whole Escape that closes it, so nothing around it closes too", () => {
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <CommentFormLayout {...props} onCancel={vi.fn()} pristine />
      </div>,
    );
    const body = screen.getByRole("textbox", { name: "Body" });
    // Cancelled: a dialog would otherwise close on the same press.
    expect(fireEvent.keyDown(body, { key: "Escape" })).toBe(false);
    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it("keeps writing through Escape, which only Cancel discards", () => {
    const onCancel = vi.fn();
    const onKeyDown = vi.fn();
    render(
      <div onKeyDown={onKeyDown}>
        <CommentFormLayout {...props} onCancel={onCancel} />
      </div>,
    );
    const body = screen.getByRole("textbox", { name: "Body" });
    expect(fireEvent.keyDown(body, { key: "Escape" })).toBe(true);
    expect(onCancel).not.toHaveBeenCalled();
    // The form does nothing with the key, so the host still hears it.
    expect(onKeyDown).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it.each(["ctrlKey", "metaKey"])("submits on Enter with %s in the writing line", (modifier) => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    render(<CommentFormLayout {...props} onSubmit={onSubmit} />);
    const body = screen.getByRole("textbox", { name: "Body" });
    // Not cancelled: a plain Enter still breaks the line.
    expect(fireEvent.keyDown(body, { key: "Enter" })).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(fireEvent.keyDown(body, { key: "Enter", [modifier]: true })).toBe(false);
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it.each([{ repeat: true }, { isComposing: true }])(
    "ignores the shortcut for a key event with %o",
    (state) => {
      const onSubmit = vi.fn((event) => event.preventDefault());
      render(<CommentFormLayout {...props} onSubmit={onSubmit} />);
      const body = screen.getByRole("textbox", { name: "Body" });
      fireEvent.keyDown(body, { key: "Enter", ctrlKey: true, ...state });
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  it("leaves the shortcut alone outside the writing line or without a commit", () => {
    const onSubmit = vi.fn((event) => event.preventDefault());
    const { rerender } = render(
      <CommentFormLayout
        {...props}
        onSubmit={onSubmit}
        guestName={{ value: "Al", onValueChange: vi.fn(), maxLength: 10 }}
      />,
    );
    const shortcut = { key: "Enter", ctrlKey: true };
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Name" }), shortcut);
    rerender(
      <CommentFormLayout
        {...props}
        onSubmit={onSubmit}
        actions={
          <button type="submit" disabled>
            Commit
          </button>
        }
      />,
    );
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Body" }), shortcut);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ["Name cannot be empty", "", true],
    ["Name contains invalid characters", "<b>", true],
    ["Name cannot be empty", "Al", false],
    ["Something failed", "", false],
    [null, "", false],
  ])("marks the guest name for the error %j on %j: %s", (errorMsg, value, invalid) => {
    render(
      <CommentFormLayout
        {...props}
        errorMsg={errorMsg}
        guestName={{ value, onValueChange: vi.fn(), maxLength: 10 }}
      />,
    );
    const name = screen.getByRole("textbox", { name: "Name" });
    expect(name).toHaveAttribute("aria-required", "true");
    expect(name).not.toHaveAttribute("required");
    expect(name.getAttribute("aria-invalid")).toBe(invalid ? "true" : null);
  });

  it("keeps a pending form open", () => {
    const onCancel = vi.fn();
    render(<CommentFormLayout {...props} loading pristine onCancel={onCancel} />);
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("textbox", { name: "Body" })).toBeDisabled();
    expect(screen.getByRole("form")).toHaveAttribute("aria-busy", "true");
    const body = screen.getByRole("textbox", { name: "Body" });
    expect(fireEvent.keyDown(body, { key: "Escape" })).toBe(true);
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("focuses the writing line on mount with the caret after existing text", () => {
    render(<CommentFormLayout {...props} autoFocus />);
    const body = screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Body" });
    expect(body).toHaveFocus();
    expect(body.selectionStart).toBe(5);
    expect(body.selectionEnd).toBe(5);
  });

  it("renders an optional guest name and shows its count near the limit", () => {
    const onValueChange = vi.fn();
    const { rerender } = render(
      <CommentFormLayout
        {...props}
        guestName={{ value: "Al", onValueChange, maxLength: 10, autoComplete: "name" }}
      />,
    );
    const name = screen.getByRole("textbox", { name: "Name" });
    expect(name).toHaveAttribute("autocomplete", "name");
    expect(screen.queryByText("2/10")).toBeNull();
    fireEvent.change(name, { target: { value: "Alice" } });
    expect(onValueChange).toHaveBeenCalledWith("Alice");
    rerender(
      <CommentFormLayout
        {...props}
        guestName={{ value: "Alexandria", onValueChange, maxLength: 10 }}
      />,
    );
    expect(screen.getByText("10/10")).toBeInTheDocument();
  });
});
