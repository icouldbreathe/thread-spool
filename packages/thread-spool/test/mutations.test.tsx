import { onlineManager, QueryClient, useQuery } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { CacheTestProvider } from "./helpers/cache";
import { useCommentMutations } from "@/react/client/hooks/useCommentMutations";
import { useSubmitComment } from "@/react/client/hooks/useSubmitComment";
import type { CommentCreateDraft, CommentPage, ThreadSpoolAdapter } from "@/core/types";
import { rootComment } from "./fixtures/comments";
import { deferred } from "./helpers/lifecycle";

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn(),
    list: vi.fn(),
    listFirstRepliesBatch: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

function createWrapper(adapter: ThreadSpoolAdapter) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  return {
    queryClient,
    Wrapper({ children }: { children: ReactNode }) {
      return (
        <CacheTestProvider
          adapter={adapter}
          sessionKey={null}
          config={{ allowAnonymous: true }}
          queryClient={queryClient}
        >
          {children}
        </CacheTestProvider>
      );
    },
  };
}

describe("comment mutations", () => {
  it("posts a root comment and invalidates every root page for the post", async () => {
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
    const adapter = createFakeAdapter({ create: vi.fn().mockResolvedValue(rootComment) });
    const { queryClient, Wrapper } = createWrapper(adapter);
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
    queryClient.setQueryData(["comments", "post-1", "newest", 1, 10], { comments: [rootComment] });
    queryClient.setQueryData(["comments", "post-1", "oldest", 2, 10], { comments: [rootComment] });
    queryClient.setQueryData(["replies", "post-1", "root-1"], { pages: [] });
    queryClient.setQueryData(["replies", "post-1", "other-parent"], { pages: [] });
    queryClient.setQueryData(["comments", "other-post", "newest", 1, 10], { comments: [] });
    const { result } = renderHook(() => useSubmitComment("post-1"), {
      wrapper: Wrapper,
    });

    const draft: CommentCreateDraft = {
      parentId: null,
      author: { type: "guest", displayName: "Guest" },
      body: {
        source: {
          value: "New root comment",
          mimeType: "text/markdown",
        },
      },
    };

    act(() => {
      result.current.submitComment(draft);
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(adapter.create).toHaveBeenCalledWith({
      discussionId: "post-1",
      draft,
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "post-1"],
    });
    expect(queryClient.getQueryState(["comments", "post-1", "newest", 1, 10])?.isInvalidated).toBe(
      true,
    );
    expect(queryClient.getQueryState(["comments", "post-1", "oldest", 2, 10])?.isInvalidated).toBe(
      true,
    );
    expect(queryClient.getQueryState(["replies", "post-1", "root-1"])?.isInvalidated).toBe(false);
    expect(
      queryClient.getQueryState(["comments", "other-post", "newest", 1, 10])?.isInvalidated,
    ).toBe(false);
    consoleLog.mockRestore();
  });

  it.each([null, "root-1"])(
    "submits with parent %s without accessing saved input",
    async (parentId) => {
      const adapter = createFakeAdapter({ create: vi.fn().mockResolvedValue(rootComment) });
      const { queryClient, Wrapper } = createWrapper(adapter);
      const commentsKey = ["comments", "post-1", "newest", 1, 10];
      const repliesKey = ["replies", "post-1", "root-1"];
      const otherRepliesKey = ["replies", "post-1", "other-parent"];
      const otherCommentsKey = ["comments", "other-post", "newest", 1, 10];
      for (const key of [commentsKey, repliesKey, otherRepliesKey, otherCommentsKey]) {
        queryClient.setQueryData(key, { comments: [] });
      }
      const saved = JSON.stringify({ input: "Legacy input", displayName: "Guest" });
      const key = "thread-spool:draft:post-1";
      const otherKey = "thread-spool:draft:other-post";
      localStorage.setItem(key, saved);
      localStorage.setItem(otherKey, saved);
      const get = vi.spyOn(Storage.prototype, "getItem");
      const set = vi.spyOn(Storage.prototype, "setItem");
      const remove = vi.spyOn(Storage.prototype, "removeItem");
      try {
        const { result, unmount } = renderHook(() => useSubmitComment("post-1"), {
          wrapper: Wrapper,
        });
        const draft: CommentCreateDraft = {
          parentId,
          author: { type: "guest", displayName: "Guest" },
          body: { source: { value: "New comment", mimeType: "text/markdown" } },
        };
        act(() => {
          result.current.submitComment(draft);
        });
        await waitFor(() => expect(result.current.isSuccess).toBe(true));
        expect(adapter.create).toHaveBeenCalledWith({ discussionId: "post-1", draft });
        expect(queryClient.getQueryState(commentsKey)?.isInvalidated).toBe(true);
        expect(queryClient.getQueryState(repliesKey)?.isInvalidated).toBe(parentId !== null);
        expect(queryClient.getQueryState(otherRepliesKey)?.isInvalidated).toBe(false);
        expect(queryClient.getQueryState(otherCommentsKey)?.isInvalidated).toBe(false);
        unmount();
        expect(get).not.toHaveBeenCalled();
        expect(set).not.toHaveBeenCalled();
        expect(remove).not.toHaveBeenCalled();
      } finally {
        get.mockRestore();
        set.mockRestore();
        remove.mockRestore();
      }
      expect(localStorage.getItem(key)).toBe(saved);
      expect(localStorage.getItem(otherKey)).toBe(saved);
    },
  );

  it("refreshes a reply and its parent roots after deleting a reply", async () => {
    const adapter = createFakeAdapter({ delete: vi.fn().mockResolvedValue(undefined) });
    const { queryClient, Wrapper } = createWrapper(adapter);
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
    queryClient.setQueryData(["comments", "post-1", "newest", 1, 10], { comments: [rootComment] });
    queryClient.setQueryData(["comments", "post-1", "oldest", 2, 10], { comments: [rootComment] });
    queryClient.setQueryData(["replies", "post-1", "root-1"], { pages: [] });
    queryClient.setQueryData(["replies", "post-1", "other-parent"], { pages: [] });
    queryClient.setQueryData(["comments", "other-post", "newest", 1, 10], { comments: [] });
    const { result } = renderHook(
      () =>
        useCommentMutations({
          commentId: "reply-1",
          discussionId: "post-1",
          parentId: "root-1",
        }),
      { wrapper: Wrapper },
    );

    act(() => {
      result.current.deleteComment();
    });

    await waitFor(() => expect(adapter.delete).toHaveBeenCalledOnce());
    await waitFor(() =>
      expect(invalidateQueries).toHaveBeenCalledWith({
        queryKey: ["comments", "post-1"],
      }),
    );

    expect(adapter.delete).toHaveBeenCalledWith({ commentId: "reply-1" });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["replies", "post-1", "root-1"],
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "post-1"],
    });
    expect(queryClient.getQueryState(["comments", "post-1", "newest", 1, 10])?.isInvalidated).toBe(
      true,
    );
    expect(queryClient.getQueryState(["comments", "post-1", "oldest", 2, 10])?.isInvalidated).toBe(
      true,
    );
    expect(queryClient.getQueryState(["replies", "post-1", "root-1"])?.isInvalidated).toBe(true);
    expect(queryClient.getQueryState(["replies", "post-1", "other-parent"])?.isInvalidated).toBe(
      false,
    );
    expect(
      queryClient.getQueryState(["comments", "other-post", "newest", 1, 10])?.isInvalidated,
    ).toBe(false);
  });
});

it.each([
  new Error("private mutation detail"),
  new DOMException("private mutation detail", "AbortError"),
])("never replays writes and forwards independent failures: %s", async (error) => {
  const adapter = createFakeAdapter({
    create: vi.fn().mockRejectedValue(error),
    update: vi.fn().mockRejectedValue(error),
    delete: vi.fn().mockRejectedValue(error),
  });
  const { queryClient, Wrapper } = createWrapper(adapter);
  queryClient.setDefaultOptions({ mutations: { retry: 2, retryDelay: 0, throwOnError: true } });
  const onError = vi.fn();
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const { result } = renderHook(
    () => ({
      create: useSubmitComment("post-1"),
      other: useCommentMutations({ discussionId: "post-1", commentId: "root-1", onError }),
    }),
    { wrapper: Wrapper },
  );
  const body = { source: { value: "draft", mimeType: "text/plain" } };
  await act(async () => {
    await expect(
      result.current.create.submitCommentAsync({
        parentId: null,
        author: { type: "guest", displayName: "Guest" },
        body,
      }),
    ).rejects.toBe(error);
    await expect(result.current.other.editCommentAsync({ body })).rejects.toBe(error);
    await expect(result.current.other.deleteCommentAsync()).rejects.toBe(error);
  });
  expect(adapter.create).toHaveBeenCalledTimes(1);
  expect(adapter.update).toHaveBeenCalledTimes(1);
  expect(adapter.delete).toHaveBeenCalledTimes(1);
  expect(onError).toHaveBeenCalledWith(error);
  expect(report).toHaveBeenCalledWith("Failed to post comment:", error);
});

describe("operation invocation scope", () => {
  it.each(
    ["root", "reply", "edit", "delete"].flatMap((kind) => ["A", "B"].map((id) => ({ kind, id }))),
  )("retains original IDs and callbacks for $kind after rerender to $id", async ({ kind, id }) => {
    const pending = deferred<typeof rootComment>();
    const adapter = createFakeAdapter({
      create: vi.fn().mockReturnValue(pending.promise),
      update: vi.fn().mockReturnValue(pending.promise),
      delete: vi.fn().mockImplementation(() => pending.promise.then(() => undefined)),
    });
    const { Wrapper, queryClient } = createWrapper(adapter);
    const oldSuccess = vi.fn();
    const newSuccess = vi.fn();
    for (const id of ["A", "B"]) {
      queryClient.setQueryData(["comments", id, "newest", 1, 10], { comments: [] });
      queryClient.setQueryData(["replies", id, "root-1", 3], { pages: [] });
    }
    const { result, rerender } = renderHook(
      ({ id, onSuccess }) => ({
        create: useSubmitComment(id),
        other: useCommentMutations({
          discussionId: id,
          commentId: id === "A" ? "original" : "replacement",
          parentId: "root-1",
          onSuccess,
        }),
      }),
      { wrapper: Wrapper, initialProps: { id: "A", onSuccess: oldSuccess } },
    );
    const draft: CommentCreateDraft = {
      parentId: kind === "reply" ? "root-1" : null,
      author: { type: "guest", displayName: "Guest" },
      body: { source: { value: "Original input", mimeType: "text/plain" } },
    };
    act(() => {
      if (kind === "root" || kind === "reply")
        result.current.create.submitComment(draft, { onSuccess: oldSuccess });
      else if (kind === "edit") result.current.other.editComment({ body: draft.body });
      else result.current.other.deleteComment();
    });
    await waitFor(() =>
      expect(
        kind === "edit" ? adapter.update : kind === "delete" ? adapter.delete : adapter.create,
      ).toHaveBeenCalledOnce(),
    );
    rerender({ id, onSuccess: newSuccess });
    await act(async () => {
      pending.resolve(rootComment);
    });
    await waitFor(() =>
      expect(queryClient.getQueryState(["comments", "A", "newest", 1, 10])?.isInvalidated).toBe(
        true,
      ),
    );
    expect(queryClient.getQueryState(["comments", "B", "newest", 1, 10])?.isInvalidated).toBe(
      false,
    );
    expect(queryClient.getQueryState(["replies", "A", "root-1", 3])?.isInvalidated).toBe(
      kind !== "root",
    );
    expect(queryClient.getQueryState(["replies", "B", "root-1", 3])?.isInvalidated).toBe(false);
    expect(oldSuccess).toHaveBeenCalledOnce();
    expect(newSuccess).not.toHaveBeenCalled();
    queryClient.clear();
  });
});

// Identical keys in distinct clients catch invalidation redirected to a replacement provider.
describe.each(["root", "reply", "edit", "delete"])("original mutation ownership: %s", (kind) => {
  it.each([false, true])(
    "uses the original adapter, client and callback after keyed remount (offline=%s)",
    async (offline) => {
      const pending = deferred<typeof rootComment>();
      const original = createFakeAdapter({
        create: vi.fn().mockReturnValue(pending.promise),
        update: vi.fn().mockReturnValue(pending.promise),
        delete: vi.fn().mockImplementation(() => pending.promise.then(() => undefined)),
      });
      const replacement = createFakeAdapter({
        create: vi.fn().mockResolvedValue(rootComment),
        update: vi.fn().mockResolvedValue(rootComment),
        delete: vi.fn().mockResolvedValue(undefined),
      });
      const oldClient = new QueryClient();
      const newClient = new QueryClient();
      const roots = ["comments", "A", "newest", 1, 10];
      const replies = ["replies", "A", "root-1", 1];
      for (const client of [oldClient, newClient])
        for (const key of [roots, replies]) client.setQueryData(key, { comments: [] });
      const oldSuccess = vi.fn();
      const newSuccess = vi.fn();
      let replaced = false;
      const wrapper = ({ children }: { children: ReactNode }) => (
        <CacheTestProvider
          key={replaced ? "new" : "old"}
          adapter={replaced ? replacement : original}
          queryClient={replaced ? newClient : oldClient}
          sessionKey={null}
        >
          {children}
        </CacheTestProvider>
      );
      const { result, rerender, unmount } = renderHook(
        () => ({
          create: useSubmitComment("A"),
          other: useCommentMutations({
            discussionId: "A",
            commentId: "original",
            parentId: "root-1",
            onSuccess: replaced ? newSuccess : oldSuccess,
          }),
        }),
        { wrapper },
      );
      const write =
        kind === "edit" ? original.update : kind === "delete" ? original.delete : original.create;
      const draft: CommentCreateDraft = {
        parentId: kind === "reply" ? "root-1" : null,
        author: { type: "guest", displayName: "Guest" },
        body: { source: { value: "original draft", mimeType: "text/plain" } },
      };
      try {
        if (offline) onlineManager.setOnline(false);
        act(() => {
          if (kind === "root" || kind === "reply")
            result.current.create.submitComment(draft, { onSuccess: oldSuccess });
          else if (kind === "edit") result.current.other.editComment({ body: draft.body });
          else result.current.other.deleteComment();
        });
        if (offline) {
          await waitFor(() =>
            expect(
              oldClient
                .getMutationCache()
                .getAll()
                .some((mutation) => mutation.state.isPaused),
            ).toBe(true),
          );
          expect(write).not.toHaveBeenCalled();
        } else await waitFor(() => expect(write).toHaveBeenCalledOnce());
        replaced = true;
        rerender();
        onlineManager.setOnline(true);
        // The original provider has left. Resume its paused work explicitly, as an
        // online host/client would; this also tests the mutation's first attempt.
        await act(async () => {
          pending.resolve(rootComment);
          await oldClient.resumePausedMutations();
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
            commentId: "original",
            draft: { body: draft.body },
          });
        else expect(write).toHaveBeenCalledWith({ commentId: "original" });
        expect(oldClient.getQueryState(roots)?.isInvalidated).toBe(true);
        expect(oldClient.getQueryState(replies)?.isInvalidated).toBe(kind !== "root");
        expect(newClient.getQueryState(roots)?.isInvalidated).toBe(false);
        expect(newClient.getQueryState(replies)?.isInvalidated).toBe(false);
      } finally {
        onlineManager.setOnline(true);
        pending.resolve(rootComment);
        await oldClient.resumePausedMutations();
        unmount();
        oldClient.clear();
        newClient.clear();
      }
    },
  );
});

it("keeps a write pending and withholds local success until its original refresh completes", async () => {
  const refresh = deferred<CommentPage>();
  const adapter = createFakeAdapter({
    create: vi.fn().mockResolvedValue(rootComment),
    list: vi.fn().mockReturnValue(refresh.promise),
  });
  const { queryClient, Wrapper } = createWrapper(adapter);
  const key = ["comments", "A", "newest", 1, 10];
  queryClient.setQueryData(key, { comments: [] });
  const onSuccess = vi.fn();
  const { result, unmount } = renderHook(
    () => {
      useQuery({
        queryKey: key,
        queryFn: () => adapter.list({ discussionId: "A", sortBy: "newest", page: 1, limit: 10 }),
        staleTime: Infinity,
      });
      return useSubmitComment("A");
    },
    { wrapper: Wrapper },
  );
  try {
    act(() => {
      result.current.submitComment(
        {
          parentId: null,
          author: { type: "guest", displayName: "Guest" },
          body: { source: { value: "draft", mimeType: "text/plain" } },
        },
        { onSuccess },
      );
    });
    await waitFor(() => expect(adapter.list).toHaveBeenCalledOnce());
    expect(result.current.loading).toBe(true);
    expect(onSuccess).not.toHaveBeenCalled();
    await act(async () => {
      refresh.resolve({ comments: [rootComment], page: 1, totalPages: 1 });
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(onSuccess).toHaveBeenCalledOnce();
  } finally {
    refresh.resolve({ comments: [], page: 1, totalPages: 1 });
    unmount();
    queryClient.clear();
  }
});
