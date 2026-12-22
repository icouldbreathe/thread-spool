import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ThreadSpool } from "@/index";
import type { CommentNode, ThreadSpoolAdapter } from "@/core/types";
import { commentNode, replyOne, rootComment } from "../fixtures/comments";
import { makeViewer } from "../helpers/viewer";

afterEach(() => vi.restoreAllMocks());

// An adapter that skipped validation can send a comment the card cannot draw.
const broken = {
  kind: "comment",
  view: {
    comment: { ...rootComment.comment, id: "broken", author: undefined },
    directReplyCount: 0,
  },
  replies: null,
} as unknown as CommentNode;

function draw(items: CommentNode[]) {
  const adapter: ThreadSpoolAdapter = {
    getViewer: vi.fn().mockResolvedValue(makeViewer({ windowSeconds: 900 })),
    getRoots: vi
      .fn()
      .mockResolvedValue({ items, totalRootCount: items.length, hasNextPage: false }),
    getReplies: vi.fn().mockResolvedValue({ items: [], continuation: null }),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };

  render(
    <ThreadSpool adapter={adapter} session={{ sessionKey: null, user: null }} discussionId="d" />,
  );
  return adapter;
}

describe("a comment that cannot be displayed", () => {
  it("stands in a box for it and keeps the rest of the discussion", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    draw([commentNode(rootComment), broken]);

    const box = await screen.findByText("This comment couldn’t be displayed.");
    // A row of the thread, so its line lights its parent's like any node's.
    expect(box.closest("li")).toHaveAttribute("data-thread-node");
    expect(screen.getByText(rootComment.comment.body.source.value)).toBeInTheDocument();
    expect(screen.queryByText("We couldn’t display the discussion. Please try again.")).toBeNull();

    expect(error).toHaveBeenCalledWith(
      "ThreadSpool: a comment could not be displayed:",
      expect.any(Error),
    );
  });

  it("keeps a broken reply to its own row", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});

    const reply = {
      ...broken,
      view: { ...broken.view, comment: { ...replyOne.comment, author: undefined } },
    } as unknown as CommentNode;

    draw([
      commentNode(
        { ...rootComment, directReplyCount: 2 },
        { items: [reply, commentNode(replyOne)], continuation: null },
      ),
    ]);

    const box = await screen.findByText("This comment couldn’t be displayed.");
    const root = box.closest("li")!.parentElement!.closest("li")!;

    expect(within(root).getByText(rootComment.comment.body.source.value)).toBeInTheDocument();
    expect(within(root).getByText(replyOne.comment.body.source.value)).toBeInTheDocument();
  });

  it("draws the comment again when new data for it arrives", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = draw([broken]);
    await screen.findByText("This comment couldn’t be displayed.");

    adapter.getRoots = vi.fn().mockResolvedValue({
      items: [commentNode({ ...rootComment, comment: { ...rootComment.comment, id: "broken" } })],
      totalRootCount: 1,
      hasNextPage: false,
    });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "oldest" } });
    expect(await screen.findByText(rootComment.comment.body.source.value)).toBeInTheDocument();
    expect(screen.queryByText("This comment couldn’t be displayed.")).toBeNull();
  });
});
