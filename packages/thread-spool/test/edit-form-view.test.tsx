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
    expect(screen.getByText("Edit your comment")).toBeVisible();
    expect(screen.queryByRole("textbox", { name: "Name" })).toBeNull();

    fireEvent.change(text, { target: { value: "Changed again" } });
    expect(props.onInputChange).toHaveBeenCalledWith("Changed again");

    fireEvent.submit(form);
    expect(props.onSubmit).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(props.onCancel).toHaveBeenCalledOnce();
  });

  it("holds back the lock's reason while the write is pending", () => {
    const { rerender } = render(<EditFormView {...props} lock="signed-out" loading />);
    expect(screen.queryByText(/signed out/)).toBeNull();
    rerender(<EditFormView {...props} lock="signed-out" />);
    expect(screen.getByText(/signed out/)).toBeVisible();
  });
});
