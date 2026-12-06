import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EditFormView, type EditFormViewProps } from "@/react/ui/forms/edit/EditFormView";

const props = {
  input: "An edited comment",
  unchanged: false,
  loading: false,
  errorMsg: null,
  maxCommentLength: 1000,
  onInputChange: vi.fn(),
  onSubmit: vi.fn((event) => event.preventDefault()),
  onCancel: vi.fn(),
} satisfies EditFormViewProps;

describe("props-only edit form", () => {
  it("renders without providers and forwards edits, submission and cancelling", () => {
    render(<EditFormView {...props} className="host-form" />);
    const form = screen.getByRole("form", { name: "Edit form" });
    expect(form).toHaveClass("thread-spool-form", "host-form");
    const text = screen.getByRole("textbox", { name: "Edit your comment" });
    expect(text).toHaveValue("An edited comment");
    expect(text).toHaveFocus();
    // The label is visible: the form stands where the comment's text was.
    expect(screen.getByText("Edit your comment")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();
    fireEvent.change(text, { target: { value: "Changed again" } });
    expect(props.onInputChange).toHaveBeenCalledWith("Changed again");
    fireEvent.submit(form);
    expect(props.onSubmit).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(props.onCancel).toHaveBeenCalledOnce();
  });

  it("locks the text and Save but still cancels when the reader may no longer edit", () => {
    render(<EditFormView {...props} lock="signed-out" />);
    expect(screen.getByRole("textbox", { name: "Edit your comment" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    // The bar says why, since the text is not empty and shows no placeholder.
    expect(screen.getByText(/signed out/)).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(props.onCancel).toHaveBeenCalledOnce();
  });

  it("holds back the lock's reason while the write is pending", () => {
    const { rerender } = render(<EditFormView {...props} lock="signed-out" loading />);
    expect(screen.queryByText(/signed out/)).toBeNull();
    rerender(<EditFormView {...props} lock="signed-out" />);
    expect(screen.getByText(/signed out/)).toBeVisible();
  });

  it("keeps Save unavailable until the text has changed", () => {
    const { rerender } = render(<EditFormView {...props} unchanged />);
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    rerender(<EditFormView {...props} />);
    expect(screen.getByRole("button", { name: "Save" })).toBeEnabled();
  });

  it("cancels on Escape only while the text is unchanged", () => {
    const { rerender } = render(<EditFormView {...props} />);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
    expect(props.onCancel).not.toHaveBeenCalled();
    rerender(<EditFormView {...props} unchanged />);
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });
    expect(props.onCancel).toHaveBeenCalledOnce();
  });

  it("carries the pending write in the button and disables the field", () => {
    render(<EditFormView {...props} loading />);
    expect(screen.getByRole("form", { name: "Edit form" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("textbox", { name: "Edit your comment" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Saving" })).toBeDisabled();
  });

  it.each([
    ["", true],
    ["   ", true],
    ["12345", false],
    ["123456", true],
  ])("gates saving for body %j", (input, disabled) => {
    render(<EditFormView {...props} input={input} maxCommentLength={5} />);
    const button = screen.getByRole("button", { name: "Save" });
    if (disabled) expect(button).toBeDisabled();
    else expect(button).toBeEnabled();
  });
});
