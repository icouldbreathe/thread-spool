import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { threadSpoolKeys } from "@/react/client/queries";
import { rootResult } from "../fixtures/comments";
import { QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { CacheTestProvider } from "../helpers/cache";
import { useCommentMutations } from "@/react/client/hooks/useCommentMutations";
import { useSubmitComment } from "@/react/client/hooks/useSubmitComment";
import type { CommentCreateDraft, CreatedComment, ThreadSpoolAdapter } from "@/core/types";
import { rootComment } from "../fixtures/comments";
import { deferred } from "../helpers/lifecycle";

function discussionValue(discussionId: string) {
  return {
    discussionId,
  };
}

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewer: vi.fn(),
    getRoots: vi.fn(),
    getReplies: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

function createWrapper(adapter: ThreadSpoolAdapter, initialDiscussionId = "post-1") {
  let discussionId = initialDiscussionId;

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return {
    queryClient,
    setDiscussionId(value: string) {
      discussionId = value;
    },
    Wrapper({ children }: { children: ReactNode }) {
      return (
        <CacheTestProvider
          adapter={adapter}
          session={{ sessionKey: null, user: null }}
          config={{ allowAnonymous: true }}
          queryClient={queryClient}
        >
          <DiscussionProvider value={discussionValue(discussionId)}>{children}</DiscussionProvider>
        </CacheTestProvider>
      );
    },
  };
}

it.each(["root", "reply", "edit", "delete"])(
  "a saved %s refreshes all of its own discussion, and no other",
  async (kind) => {
    const adapter = createFakeAdapter({
      create: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
      update: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
      delete: vi.fn().mockResolvedValue(undefined),
    });
    const { queryClient, Wrapper } = createWrapper(adapter);
    const page = { limit: 10, previewLimit: 3 };
    const keys = (discussionId: string) => [
      threadSpoolKeys.rootPage({ discussionId, sortBy: "newest", page: 1, ...page }),
      threadSpoolKeys.rootPage({ discussionId, sortBy: "oldest", page: 2, ...page }),
      threadSpoolKeys.replyPages(discussionId, "root-1", 15),
      threadSpoolKeys.replyPages(discussionId, "other-parent", 15),
    ];
    for (const key of [...keys("post-1"), ...keys("other-post")]) queryClient.setQueryData(key, {});

    const { result } = renderHook(
      () => ({
        create: useSubmitComment(),
        other: useCommentMutations({ commentId: "reply-1" }),
      }),
      { wrapper: Wrapper },
    );
    const body = { source: { value: "New text", mimeType: "text/plain" } } as const;

    act(() => {
      if (kind === "edit") result.current.other.editComment({ body });
      else if (kind === "delete") result.current.other.deleteComment();
      else
        result.current.create.submitComment({ parentId: kind === "reply" ? "root-1" : null, body });
    });

    const stale = (discussionId: string) =>
      keys(discussionId).map((key) => queryClient.getQueryState(key)?.isInvalidated);
    await waitFor(() => expect(stale("post-1")).toEqual([true, true, true, true]));
    expect(stale("other-post")).toEqual([false, false, false, false]);
  },
);

describe("operation invocation scope", () => {
  it.each(
    ["root", "reply", "edit", "delete"].flatMap((kind) => ["A", "B"].map((id) => ({ kind, id }))),
  )("retains original IDs and callbacks for $kind after rerender to $id", async ({ kind, id }) => {
    const pending = deferred<CreatedComment>();
    const adapter = createFakeAdapter({
      create: vi.fn().mockReturnValue(pending.promise),
      update: vi.fn().mockReturnValue(pending.promise),
      delete: vi.fn().mockImplementation(() => pending.promise.then(() => undefined)),
    });

    const { Wrapper, queryClient, setDiscussionId } = createWrapper(adapter, "A");
    const oldSuccess = vi.fn();
    const newSuccess = vi.fn();

    for (const id of ["A", "B"]) {
      queryClient.setQueryData(
        threadSpoolKeys.rootPage({
          discussionId: id,
          sortBy: "newest",
          page: 1,
          limit: 10,
          previewLimit: 3,
        }),
        rootResult([]),
      );

      queryClient.setQueryData(threadSpoolKeys.replyPages(id, "root-1", 3), { pages: [] });
    }

    const { result, rerender } = renderHook(
      ({ id, onSuccess }) => ({
        create: useSubmitComment(),
        other: useCommentMutations({
          commentId: id === "A" ? "original" : "replacement",
          onSuccess,
        }),
      }),
      { wrapper: Wrapper, initialProps: { id: "A", onSuccess: oldSuccess } },
    );

    const draft: CommentCreateDraft = {
      parentId: kind === "reply" ? "root-1" : null,
      guestName: "Guest",
      body: { source: { value: "Original input", mimeType: "text/plain" } },
    };

    act(() => {
      if (kind === "root" || kind === "reply")
        result.current.create.submitComment(draft, { onSuccess: oldSuccess });
      else if (kind === "edit") result.current.other.editComment({ body: draft.body });
      else result.current.other.deleteComment();
    });

    await waitFor(() => {
      if (kind === "edit") expect(adapter.update).toHaveBeenCalledOnce();
      else if (kind === "delete") expect(adapter.delete).toHaveBeenCalledOnce();
      else expect(adapter.create).toHaveBeenCalledOnce();
    });

    setDiscussionId(id);
    rerender({ id, onSuccess: newSuccess });
    await act(async () => {
      pending.resolve({ comment: rootComment.comment });
    });

    await waitFor(() =>
      expect(
        queryClient.getQueryState(
          threadSpoolKeys.rootPage({
            discussionId: "A",
            sortBy: "newest",
            page: 1,
            limit: 10,
            previewLimit: 3,
          }),
        )?.isInvalidated,
      ).toBe(true),
    );

    expect(
      queryClient.getQueryState(
        threadSpoolKeys.rootPage({
          discussionId: "B",
          sortBy: "newest",
          page: 1,
          limit: 10,
          previewLimit: 3,
        }),
      )?.isInvalidated,
    ).toBe(false);

    expect(
      queryClient.getQueryState(threadSpoolKeys.replyPages("A", "root-1", 3))?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(threadSpoolKeys.replyPages("B", "root-1", 3))?.isInvalidated,
    ).toBe(false);
    expect(oldSuccess).toHaveBeenCalledOnce();
    expect(newSuccess).not.toHaveBeenCalled();

    queryClient.clear();
  });
});

// Both clients hold the same keys, so a refresh sent to the replacement provider's client shows.
it.each(["root", "reply", "edit", "delete"])(
  "a pending %s keeps its adapter, client and callback after a keyed remount",
  async (kind) => {
    const pending = deferred<CreatedComment>();
    const original = createFakeAdapter({
      create: vi.fn().mockReturnValue(pending.promise),
      update: vi.fn().mockReturnValue(pending.promise),
      delete: vi.fn().mockImplementation(() => pending.promise.then(() => undefined)),
    });

    const replacement = createFakeAdapter({
      create: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
      update: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
      delete: vi.fn().mockResolvedValue(undefined),
    });

    const oldClient = new QueryClient();
    const newClient = new QueryClient();

    const roots = threadSpoolKeys.rootPage({
      discussionId: "A",
      sortBy: "newest",
      page: 1,
      limit: 10,
      previewLimit: 3,
    });

    const replies = threadSpoolKeys.replyPages("A", "root-1", 1);
    for (const client of [oldClient, newClient])
      for (const key of [roots, replies]) client.setQueryData(key, rootResult([]));

    const oldSuccess = vi.fn();
    const newSuccess = vi.fn();
    let replaced = false;

    const wrapper = ({ children }: { children: ReactNode }) => (
      <CacheTestProvider
        key={replaced ? "new" : "old"}
        adapter={replaced ? replacement : original}
        queryClient={replaced ? newClient : oldClient}
        session={{ sessionKey: null, user: null }}
      >
        <DiscussionProvider value={discussionValue("A")}>{children}</DiscussionProvider>
      </CacheTestProvider>
    );

    const { result, rerender, unmount } = renderHook(
      () => ({
        create: useSubmitComment(),
        other: useCommentMutations({
          commentId: "original",
          onSuccess: replaced ? newSuccess : oldSuccess,
        }),
      }),
      { wrapper },
    );

    let write:
      | ThreadSpoolAdapter["create"]
      | ThreadSpoolAdapter["update"]
      | ThreadSpoolAdapter["delete"];

    if (kind === "edit") write = original.update;
    else if (kind === "delete") write = original.delete;
    else write = original.create;

    const draft: CommentCreateDraft = {
      parentId: kind === "reply" ? "root-1" : null,
      guestName: "Guest",
      body: { source: { value: "original draft", mimeType: "text/plain" } },
    };

    try {
      act(() => {
        if (kind === "root" || kind === "reply")
          result.current.create.submitComment(draft, { onSuccess: oldSuccess });
        else if (kind === "edit") result.current.other.editComment({ body: draft.body });
        else result.current.other.deleteComment();
      });

      await waitFor(() => expect(write).toHaveBeenCalledOnce());

      replaced = true;
      rerender();
      await act(async () => {
        pending.resolve({ comment: rootComment.comment });
      });

      await waitFor(() => expect(oldSuccess).toHaveBeenCalledOnce());
      expect(newSuccess).not.toHaveBeenCalled();
      expect(write).toHaveBeenCalledOnce();
      expect(replacement.create).not.toHaveBeenCalled();
      expect(replacement.update).not.toHaveBeenCalled();
      expect(replacement.delete).not.toHaveBeenCalled();

      if (kind === "root" || kind === "reply")
        expect(write).toHaveBeenCalledWith({ discussionId: "A", draft });
      else if (kind === "edit")
        expect(write).toHaveBeenCalledWith({
          discussionId: "A",
          commentId: "original",
          draft: { body: draft.body },
        });
      else expect(write).toHaveBeenCalledWith({ discussionId: "A", commentId: "original" });

      expect(oldClient.getQueryState(roots)?.isInvalidated).toBe(true);
      expect(oldClient.getQueryState(replies)?.isInvalidated).toBe(true);
      expect(newClient.getQueryState(roots)?.isInvalidated).toBe(false);
      expect(newClient.getQueryState(replies)?.isInvalidated).toBe(false);
    } finally {
      pending.resolve({ comment: rootComment.comment });
      unmount();
      oldClient.clear();
      newClient.clear();
    }
  },
);
