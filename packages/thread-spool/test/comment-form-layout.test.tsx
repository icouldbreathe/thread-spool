import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  CommentFormLayout,
  type CommentFormLayoutProps,
} from "@/react/ui/forms/layout/CommentFormLayout";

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

describe("comment form help", () => {
  const information = { title: "Discussion rules", body: "Be kind.\nStay on topic." };

  const formatting = {
    title: "Formatting",
    formats: [
      { label: "Bold", syntax: "**text**" },
      { label: "Quote", syntax: "> text" },
    ],
  };

  const formHelp = { information, formatting };
  const name = "Discussion rules, Formatting";
  const help = () => document.querySelector<HTMLElement>("[popover]")!;

  /** jsdom has no popovers, so this stands in for one the browser is showing. */
  function showHelp() {
    const popover = help();
    const hidePopover = vi.fn();
    const matches = popover.matches.bind(popover);

    Object.assign(popover, {
      showPopover: vi.fn(),
      hidePopover,
      matches: (selector: string) => selector === ":popover-open" || matches(selector),
    });

    return hidePopover;
  }

  it.each([undefined, null])("offers none when it is %s", (given) => {
    render(<CommentFormLayout {...props} formHelp={given} />);
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(help()).toBeNull();
  });

  it("opens from a button named by its titles and tied to a native popover", () => {
    render(<CommentFormLayout {...props} formHelp={formHelp} />);

    const button = screen.getByRole("button", { name });
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("popovertarget", help().id);
    // A press after hover has opened the help must not close it.
    expect(button).toHaveAttribute("popovertargetaction", "show");
    expect(button).toHaveAttribute("interestfor", help().id);
    expect(help()).toHaveAttribute("popover", "auto");
    expect(help()).toHaveAttribute("aria-label", name);
    // The help is offered, not read out with the field.
    expect(screen.getByRole("textbox", { name: "Body" })).not.toHaveAccessibleDescription();
  });

  it("shows the information, then the formatting, each under its title", () => {
    render(<CommentFormLayout {...props} formHelp={formHelp} />);

    const [about, syntax] = help().children;
    const texts = (selector: string) =>
      [...syntax.querySelectorAll(selector)].map((element) => element.textContent);

    expect([...about.children].map((element) => element.textContent)).toEqual([
      "Discussion rules",
      "Be kind.\nStay on topic.",
    ]);

    expect(syntax.firstElementChild).toHaveTextContent("Formatting");
    expect(texts("dt")).toEqual(["Bold", "Quote"]);
    expect(texts("dd")).toEqual(["**text**", "> text"]);
  });

  it.each([
    ["information", { information }, "Discussion rules", "Discussion rulesBe kind. Stay on topic."],
    ["formatting", { formatting }, "Formatting", "FormattingBold**text**Quote> text"],
  ])("shows %s alone, named by its title", (_name, given, title, content) => {
    render(<CommentFormLayout {...props} formHelp={given} />);
    expect(screen.getByRole("button", { name: title })).toBeInTheDocument();
    expect(help().children).toHaveLength(1);
    expect(help()).toHaveTextContent(content);
  });

  it("starts a new paragraph at each blank line of the body", () => {
    const body = "\nBe kind.\nStay on topic.\n\n \nNo spoilers.\n";
    render(<CommentFormLayout {...props} formHelp={{ information: { title: "Rules", body } }} />);
    expect([...help().querySelectorAll("p")].map((element) => element.textContent)).toEqual([
      "Rules",
      "Be kind.\nStay on topic.",
      "No spoilers.",
    ]);
  });

  it("keeps the help in the tab order, so a keyboard can scroll it", () => {
    render(<CommentFormLayout {...props} formHelp={formHelp} />);
    expect(help()).toHaveAttribute("tabindex", "0");
  });

  it("keeps focus in the writing line while the button is pressed", () => {
    render(<CommentFormLayout {...props} formHelp={formHelp} />);
    const button = screen.getByRole("button", { name });
    expect(fireEvent.mouseDown(button)).toBe(false);
  });

  it("closes showing help on Escape and nothing else", () => {
    const onCancel = vi.fn();
    const onKeyDown = vi.fn();

    render(
      <div onKeyDown={onKeyDown}>
        <CommentFormLayout {...props} formHelp={formHelp} onCancel={onCancel} pristine />
      </div>,
    );

    const body = screen.getByRole("textbox", { name: "Body" });
    const hidePopover = showHelp();

    // Cancelled, so the form hides the help itself. Left to the browser, help opened
    // by hover or focus takes a dialog around it along.
    expect(fireEvent.keyDown(body, { key: "Escape" })).toBe(false);
    expect(hidePopover).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
    expect(onKeyDown).not.toHaveBeenCalled();
  });

  it("cancels on Escape while the help is closed", () => {
    const onCancel = vi.fn();
    render(<CommentFormLayout {...props} formHelp={formHelp} onCancel={onCancel} pristine />);
    fireEvent.keyDown(screen.getByRole("textbox", { name: "Body" }), { key: "Escape" });
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it("closes the help when focus moves out of its form, and not within it", () => {
    render(
      <>
        <CommentFormLayout {...props} formHelp={formHelp} />
        <button type="button">Elsewhere</button>
      </>,
    );

    const body = screen.getByRole("textbox", { name: "Body" });
    const hidePopover = showHelp();

    body.focus();
    help().focus();
    expect(help()).toHaveFocus();
    expect(hidePopover).not.toHaveBeenCalled();

    screen.getByRole("button", { name: "Elsewhere" }).focus();
    expect(hidePopover).toHaveBeenCalledOnce();
  });
});
