import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpool } from "@/index";
import type { ThreadSpoolAdapter } from "@/core/types";
import primitives from "@/react/ui/primitives/primitives.module.css";
import { commentNode, rootComment, rootResult } from "./fixtures/comments";

function draw(getRootComments: ThreadSpoolAdapter["getRootComments"]) {
  render(
    <ThreadSpool
      adapter={{
        getViewerCommentPolicy: vi
          .fn()
          .mockResolvedValue({ viewerId: null, canModerate: false, editWindowSeconds: 900 }),
        getRootComments,
        getReplies: vi.fn().mockResolvedValue({ items: [], continuation: null }),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      }}
      session={{ sessionKey: null, viewer: null }}
      discussionId="empty"
    />,
  );
}

const navigation = () => screen.queryByRole("navigation", { name: "Comment navigation" });

describe("feed with nothing to show", () => {
  it("invites the first comment, with nothing to sort or page through", async () => {
    draw(vi.fn().mockResolvedValue(rootResult([], 1)));
    expect(await screen.findByText("No comments yet.")).toBeInTheDocument();
    expect(screen.getByText("Be the first!")).toBeInTheDocument();
    expect(navigation()).not.toBeInTheDocument();
  });

  it("seats a waiting face where the first comment's avatar will be", async () => {
    draw(vi.fn().mockResolvedValue(rootResult([], 1)));
    const title = await screen.findByText("No comments yet.");
    const face = title
      .closest("div")!
      .parentElement!.querySelector(`.${primitives.avatarFallback}`);
    // Decoration beside words that already say the discussion is empty.
    expect(face).toHaveAttribute("aria-hidden", "true");
    expect(face?.querySelector("svg path")).not.toBeNull();
    expect(face?.querySelectorAll("svg circle")).toHaveLength(2);
  });

  it("only says a later page is empty, and keeps the way back", async () => {
    draw(({ page }) =>
      Promise.resolve({
        items: page === 1 ? [commentNode(rootComment)] : [],
        page,
        hasNextPage: page === 1,
      }),
    );
    fireEvent.click(await screen.findByRole("button", { name: "Next page" }));
    expect(await screen.findByText("No comments on this page.")).toBeInTheDocument();
    expect(screen.queryByText("Be the first!")).not.toBeInTheDocument();
    expect(navigation()).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous page" })).not.toHaveAttribute(
      "aria-disabled",
    );
  });
});
