import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool, type ThreadSpoolConfig } from "@/index";
import CommentsLoading from "@/react/ui/comments/CommentsLoading";
import card from "@/react/ui/comments/card/card.module.css";
import prose from "@/react/ui/comments/card/prose.module.css";

/** The drawings in the status region: the rows, and the sort button's block. */
const drawings = (status: HTMLElement) => status.querySelectorAll(':scope > [aria-hidden="true"]');

describe("comments loading", () => {
  it("announces the skeleton rows as one status", () => {
    render(<CommentsLoading loading immediate count={3} />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(/^Loading comments$/);
    expect(status.querySelectorAll("li")).toHaveLength(3);
    expect(status.querySelector("ul")).toHaveAttribute("aria-hidden", "true");
  });

  it("builds each row from the card's own parts, with nothing to act on", () => {
    render(<CommentsLoading loading immediate count={3} />);
    const status = screen.getByRole("status");
    for (const row of status.querySelectorAll("li")) {
      const parts = [
        `.${card.card} > .${card.header} > .${card.avatarSlot}`,
        `.${card.header} > .${card.identity} > .${card.author}`,
        `.${card.identity} > .${card.byline}`,
        `.${card.card} > .${card.content} > .${prose.prose}`,
        `.${card.content} > .${card.meta} > .${card.when}`,
        `.${card.meta} > .${card.actions} > .${card.action}`,
      ];
      for (const part of parts) expect(row.querySelector(part), part).not.toBeNull();
    }
    // It borrows the card's looks without posing as a comment.
    expect(
      status.querySelector("a, button, [role='article'], [class*='thread-spool-']"),
    ).toBeNull();
  });

  it("holds the sort button's place only when asked, apart from the rows", () => {
    const { rerender } = render(<CommentsLoading loading immediate count={2} />);
    const status = screen.getByRole("status");
    expect(drawings(status)).toHaveLength(1);

    rerender(<CommentsLoading loading immediate count={2} showSort />);
    expect(drawings(status)).toHaveLength(2);
    expect(status.querySelectorAll("li")).toHaveLength(2);
    expect(status).toHaveTextContent(/^Loading comments$/);
  });

  it("writes the text variant beside a busy mark", () => {
    render(<CommentsLoading loading immediate type="text" />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(/^Loading comments$/);
    expect(status.firstElementChild?.tagName).toBe("svg");
    expect(status.firstElementChild).toHaveAttribute("aria-hidden", "true");
  });
});

describe("the feed's first load", () => {
  const oneOrder = [{ value: "newest", label: "Newest" }];

  it.each<{ name: string; config: ThreadSpoolConfig; rows: number; sort: boolean }>([
    { name: "the defaults", config: {}, rows: 3, sort: true },
    { name: "a two-comment page", config: { commentsPerPage: 2 }, rows: 2, sort: true },
    {
      name: "one order and a one-comment page",
      config: { commentsPerPage: 1, sortOptions: oneOrder },
      rows: 1,
      sort: false,
    },
  ])("draws what the configuration promises: $name", ({ config, rows, sort }) => {
    const never = () => new Promise<never>(() => {});
    render(
      <ThreadSpool
        adapter={{
          getViewerCommentPolicy: vi.fn(never),
          getRootComments: vi.fn(never),
          getReplies: vi.fn(never),
          create: vi.fn(),
          update: vi.fn(),
          delete: vi.fn(),
        }}
        session={{ sessionKey: null, viewer: null }}
        discussionId="loading"
        config={config}
      />,
    );
    const status = screen.getByText("Loading comments").closest<HTMLElement>('[role="status"]')!;
    expect(status.querySelectorAll("li")).toHaveLength(rows);
    expect(drawings(status)).toHaveLength(sort ? 2 : 1);
  });
});
