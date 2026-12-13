import { makeViewer } from "./helpers/viewer";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient } from "@tanstack/react-query";
import { expect, it, vi } from "vitest";
import type { CommentNode, RootCommentPage, ThreadSpoolAdapter } from "@/core/types";
import { invalidateDiscussionComments, threadSpoolKeys } from "@/react/client/queries";
import { CachedDiscussion } from "./helpers/cache";
import { commentNode, rootComment, replyOne } from "./fixtures/comments";

function setup(node: CommentNode) {
  let page: RootCommentPage = { items: [node], hasNextPage: false };
  const adapter: ThreadSpoolAdapter = {
    getRootComments: vi.fn(async () => page),
    getReplies: vi.fn(async () => ({ items: [commentNode(replyOne)], continuation: null })),
    getViewer: vi.fn(async () => makeViewer({ windowSeconds: 0 })),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<CachedDiscussion adapter={adapter} discussionId="mounting" queryClient={client} />);
  return {
    adapter,
    client,
    async refresh(next: CommentNode) {
      page = { ...page, items: [next] };
      await act(() => invalidateDiscussionComments(client, "mounting"));
    },
  };
}

it.each(["comment", "tombstone"] as const)(
  "does not create a reply query for a %s leaf",
  async (kind) => {
    const node: CommentNode =
      kind === "comment"
        ? commentNode({ ...rootComment, directReplyCount: 0 })
        : {
            kind: "tombstone",
            view: { tombstone: { id: "root-1", parentId: null }, directReplyCount: 0 },
            replies: null,
          };
    const { client, adapter } = setup(node);
    await screen.findByText(kind === "comment" ? "Root comment" : "Deleted comment");
    expect(
      client.getQueryState(threadSpoolKeys.replyPages("mounting", "root-1", 15)),
    ).toBeUndefined();
    expect(adapter.getReplies).not.toHaveBeenCalled();
  },
);

it.each(["count", "preview", "continuation"] as const)(
  "mounts replies when supported by %s",
  async (evidence) => {
    const node = commentNode(
      { ...rootComment, directReplyCount: evidence === "count" ? 1 : 0 },
      evidence === "preview"
        ? { items: [commentNode(replyOne)], continuation: null }
        : evidence === "continuation"
          ? { items: [], continuation: "next" }
          : null,
    );
    const { client, adapter } = setup(node);
    await screen.findByText("Root comment");
    expect(
      client.getQueryState(threadSpoolKeys.replyPages("mounting", "root-1", 15)),
    ).toBeDefined();
    if (evidence === "preview") await screen.findByText("First reply");
    else expect(screen.getByRole("button", { name: "Load more replies" })).toBeInTheDocument();
    expect(adapter.getReplies).not.toHaveBeenCalled();
    expect(
      client.getQueryState(threadSpoolKeys.replyPages("mounting", "reply-1", 15)),
    ).toBeUndefined();
  },
);

it("mounts new replies after refresh and removes them on confirmed empty parent data", async () => {
  const leaf = commentNode({ ...rootComment, directReplyCount: 0 });
  const parent = commentNode({ ...rootComment, directReplyCount: 1 });
  const { client, adapter, refresh } = setup(leaf);
  await screen.findByText("Root comment");
  await refresh(parent);
  fireEvent.click(await screen.findByRole("button", { name: "Load more replies" }));
  await screen.findByText("First reply");
  fireEvent.click(screen.getByRole("button", { name: "Hide 1 reply" }));
  fireEvent.click(screen.getByRole("button", { name: "View 1 reply" }));
  expect(adapter.getReplies).toHaveBeenCalledOnce();
  await refresh(leaf);
  await waitFor(() => expect(screen.queryByText("First reply")).toBeNull());
  expect(client.getQueryData(threadSpoolKeys.replyPages("mounting", "root-1", 15))).toBeDefined();
  await refresh(parent);
  expect(screen.queryByText("First reply")).toBeNull();
  expect(await screen.findByRole("button", { name: "Load more replies" })).toBeInTheDocument();
});
