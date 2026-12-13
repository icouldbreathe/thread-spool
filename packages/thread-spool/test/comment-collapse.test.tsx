import { noPostedReplies } from "@/react/ui/discussion/postedReplies";
import { useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollapsibleBody } from "@/react/ui/comments/card/CollapsibleBody";
import CommentCard from "@/react/ui/comments/card/CommentCard";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { DiscussionInteractionProvider } from "@/react/ui/discussion/DiscussionInteractionContext";
import type { ThreadSpoolAdapter, ThreadSpoolConfig } from "@/core/types";
import { rootComment } from "./fixtures/comments";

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
      constructor(callback: () => void) {
        resize = callback;
      }
      observe() {}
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

describe("CommentCard collapsing", () => {
  const adapter: ThreadSpoolAdapter = {
    getViewerCommentPolicy: vi
      .fn()
      .mockResolvedValue({ viewerId: null, canModerate: false, editWindowSeconds: 3600 }),
    getRootComments: vi.fn(),
    getReplies: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn().mockResolvedValue(undefined),
  };

  function card(config?: ThreadSpoolConfig, isHighlighted = false) {
    return (
      <ThreadSpoolProvider
        adapter={adapter}
        session={{ sessionKey: "test-session", viewer: null }}
        config={config}
      >
        <DiscussionProvider value={{ discussionId: "demo-post" }}>
          <DiscussionInteractionProvider
            value={{
              onCommentCreated: vi.fn(),
              onHighlightShown: vi.fn(),
              onHighlightEnd: vi.fn(),
              highlightedCommentId: null,
              postedReplies: noPostedReplies,
              onCommentUpdated: vi.fn(),
              onCommentDeleted: vi.fn(),
            }}
          >
            <CommentCard
              node={{ kind: "comment", view: rootComment, replies: null }}
              isHighlighted={isHighlighted}
            />
          </DiscussionInteractionProvider>
        </DiscussionProvider>
      </ThreadSpoolProvider>
    );
  }

  it("collapses a tall comment by default, at 14 lines", () => {
    bodyHeight = 14 * LINE_HEIGHT * 1.25 + 1;
    render(card());

    expect(screen.getByRole("button", { name: "Show more" })).toBeInTheDocument();
  });

  it("leaves a comment of fewer than 14 lines whole by default", () => {
    bodyHeight = 14 * LINE_HEIGHT * 1.25;
    render(card());

    expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
  });

  it("takes the number of lines from the configuration", () => {
    // Too short for 14 lines, tall enough for 6.
    bodyHeight = 6 * LINE_HEIGHT * 1.25 + 1;
    render(card({ collapsedCommentLines: 6 }));

    expect(screen.getByRole("button", { name: "Show more" })).toBeInTheDocument();
  });

  it("leaves a tall comment whole when collapsing is off", () => {
    bodyHeight = 1000;
    render(card({ collapseLongComments: false }));

    expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
  });

  it("shows a newly posted comment whole", () => {
    bodyHeight = 1000;
    render(card(undefined, true));

    expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
  });
});
