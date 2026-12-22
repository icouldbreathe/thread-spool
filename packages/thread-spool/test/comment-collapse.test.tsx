import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollapsibleBody } from "@/react/ui/comments/card/CollapsibleBody";

// jsdom does no layout, so the body's height and line height are set here, for the one
// element CollapsibleBody makes focusable by script.
const LINE_HEIGHT = 20;
let bodyHeight = 0;
let resize: (() => void) | undefined;

const isBody = (element: Element) => element.getAttribute("tabindex") === "-1";

beforeEach(() => {
  bodyHeight = 0;
  resize = undefined;

  Object.defineProperty(HTMLElement.prototype, "scrollHeight", {
    configurable: true,
    get(this: HTMLElement) {
      return isBody(this) ? bodyHeight : 0;
    },
  });

  const real = window.getComputedStyle.bind(window);
  vi.spyOn(window, "getComputedStyle").mockImplementation((element, pseudo) => {
    const style = real(element, pseudo);
    if (isBody(element)) Object.defineProperty(style, "lineHeight", { value: `${LINE_HEIGHT}px` });
    return style;
  });

  vi.stubGlobal(
    "ResizeObserver",
    class {
      callback: () => void;
      constructor(callback: () => void) {
        this.callback = callback;
      }
      observe() {
        resize = this.callback;
      }
      disconnect() {}
    },
  );
});

afterEach(() => {
  delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight;
  vi.unstubAllGlobals();
});

function Harness({
  lines = 4,
  startExpanded = false,
}: {
  lines?: number;
  startExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(startExpanded);
  return (
    <CollapsibleBody lines={lines} expanded={expanded} onExpand={() => setExpanded(true)}>
      <p>The body</p>
      <a href="https://example.com">A link</a>
    </CollapsibleBody>
  );
}

const body = () => screen.getByText("The body").parentElement as HTMLElement;

describe("CollapsibleBody", () => {
  it("leaves a body within its lines whole", () => {
    bodyHeight = 4 * LINE_HEIGHT;
    render(<Harness />);

    expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
    expect(body()).not.toHaveAttribute("data-collapsed");
  });

  it("collapses a body only when it runs a quarter past its lines", () => {
    bodyHeight = 4 * LINE_HEIGHT * 1.25;

    const { unmount } = render(<Harness />);
    expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();

    unmount();

    bodyHeight = 4 * LINE_HEIGHT * 1.25 + 1;
    render(<Harness />);
    expect(screen.getByRole("button", { name: "Show more" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );

    expect(body()).toHaveAttribute("data-collapsed", "true");
  });

  it("shows the whole body for good once the button is pressed, and moves focus to it", () => {
    bodyHeight = 1000;
    render(<Harness />);

    const button = screen.getByRole("button", { name: "Show more" });
    expect(button).toHaveAttribute("aria-controls", body().id);

    fireEvent.click(button);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(body()).not.toHaveAttribute("data-collapsed");
    expect(body()).toHaveFocus();

    // Measured again, a body that is still tall stays shown.
    act(() => resize?.());
    expect(body()).not.toHaveAttribute("data-collapsed");
  });

  it("shows the whole body when focus reaches inside the cut part, but not the body itself", () => {
    bodyHeight = 1000;
    render(<Harness />);

    act(() => body().focus());
    expect(body()).toHaveAttribute("data-collapsed", "true");

    act(() => screen.getByRole("link", { name: "A link" }).focus());
    expect(body()).not.toHaveAttribute("data-collapsed");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("starts whole when told to, however tall", () => {
    bodyHeight = 1000;
    render(<Harness startExpanded />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(body()).not.toHaveAttribute("data-collapsed");
  });

  it("measures again when what is inside changes size", () => {
    bodyHeight = 1000;
    render(<Harness />);
    expect(body()).toHaveAttribute("data-collapsed", "true");

    bodyHeight = 2 * LINE_HEIGHT;
    act(() => resize?.());

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(body()).not.toHaveAttribute("data-collapsed");

    bodyHeight = 1000;
    act(() => resize?.());
    expect(screen.getByRole("button", { name: "Show more" })).toBeInTheDocument();
  });
});
