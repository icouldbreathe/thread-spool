import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { threadSpoolKeys } from "@/react/client/queries";
import { rootResult } from "./fixtures/comments";
import { onlineManager, QueryClient, useQuery } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { CacheTestProvider } from "./helpers/cache";
import { useCommentMutations } from "@/react/client/hooks/useCommentMutations";
import { useSubmitComment } from "@/react/client/hooks/useSubmitComment";
import type {
  CommentCreateDraft,
  CreatedComment,
  RootCommentPage,
  ThreadSpoolAdapter,
} from "@/core/types";
import { rootComment } from "./fixtures/comments";
import { deferred } from "./helpers/lifecycle";

function discussionValue(discussionId: string) {
  return {
    discussionId,
  };
}

function createFakeAdapter(overrides: Partial<ThreadSpoolAdapter> = {}): ThreadSpoolAdapter {
  return {
    getViewerCommentPolicy: vi.fn(),
    getRootComments: vi.fn(),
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
          session={{ sessionKey: null, viewer: null }}
          config={{ allowAnonymous: true }}
          queryClient={queryClient}
        >
          <DiscussionProvider value={discussionValue(discussionId)}>{children}</DiscussionProvider>
        </CacheTestProvider>
      );
    },
  };
}

describe("comment mutations", () => {
  it("posts a root comment and invalidates every root page for the post", async () => {
    const consoleLog = vi.spyOn(console, "log").mockImplementation(() => {});
    const adapter = createFakeAdapter({
      create: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
    });
    const { queryClient, Wrapper } = createWrapper(adapter);
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries");
    queryClient.setQueryData(
      threadSpoolKeys.rootPage({
        discussionId: "post-1",
        sortBy: "newest",
        page: 1,
        limit: 10,
        previewLimit: 3,
      }),
      rootResult([rootComment]),
    );
    queryClient.setQueryData(
      threadSpoolKeys.rootPage({
        discussionId: "post-1",
        sortBy: "oldest",
        page: 2,
        limit: 10,
        previewLimit: 3,
      }),
      rootResult([rootComment]),
    );
    queryClient.setQueryData(threadSpoolKeys.replyPages("post-1", "root-1", 15), { pages: [] });
    queryClient.setQueryData(threadSpoolKeys.replyPages("post-1", "other-parent", 15), {
      pages: [],
    });
    queryClient.setQueryData(
      threadSpoolKeys.rootPage({
        discussionId: "other-post",
        sortBy: "newest",
        page: 1,
        limit: 10,
        previewLimit: 3,
      }),
      rootResult([]),
    );
    const { result } = renderHook(() => useSubmitComment(), {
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
    expect(
      queryClient.getQueryState(
        threadSpoolKeys.rootPage({
          discussionId: "post-1",
          sortBy: "newest",
          page: 1,
          limit: 10,
          previewLimit: 3,
        }),
      )?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(
        threadSpoolKeys.rootPage({
          discussionId: "post-1",
          sortBy: "oldest",
          page: 2,
          limit: 10,
          previewLimit: 3,
        }),
      )?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(threadSpoolKeys.replyPages("post-1", "root-1", 15))?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(
        threadSpoolKeys.rootPage({
          discussionId: "other-post",
          sortBy: "newest",
          page: 1,
          limit: 10,
          previewLimit: 3,
        }),
      )?.isInvalidated,
    ).toBe(false);
    consoleLog.mockRestore();
  });

  it.each([null, "root-1"])(
    "submits with parent %s without accessing saved input",
    async (parentId) => {
      const adapter = createFakeAdapter({
        create: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
      });
      const { queryClient, Wrapper } = createWrapper(adapter);
      const commentsKey = threadSpoolKeys.rootPage({
        discussionId: "post-1",
        sortBy: "newest",
        page: 1,
        limit: 10,
        previewLimit: 3,
      });
      const repliesKey = threadSpoolKeys.replyPages("post-1", "root-1", 15);
      const otherRepliesKey = threadSpoolKeys.replyPages("post-1", "other-parent", 15);
      const otherCommentsKey = threadSpoolKeys.rootPage({
        discussionId: "other-post",
        sortBy: "newest",
        page: 1,
        limit: 10,
        previewLimit: 3,
      });
      for (const key of [commentsKey, repliesKey, otherRepliesKey, otherCommentsKey]) {
        queryClient.setQueryData(key, rootResult([]));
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
        const { result, unmount } = renderHook(() => useSubmitComment(), { wrapper: Wrapper });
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
        expect(queryClient.getQueryState(repliesKey)?.isInvalidated).toBe(true);
        expect(queryClient.getQueryState(otherRepliesKey)?.isInvalidated).toBe(true);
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
    queryClient.setQueryData(
      threadSpoolKeys.rootPage({
        discussionId: "post-1",
        sortBy: "newest",
        page: 1,
        limit: 10,
        previewLimit: 3,
      }),
      rootResult([rootComment]),
    );
    queryClient.setQueryData(
      threadSpoolKeys.rootPage({
        discussionId: "post-1",
        sortBy: "oldest",
        page: 2,
        limit: 10,
        previewLimit: 3,
      }),
      rootResult([rootComment]),
    );
    queryClient.setQueryData(threadSpoolKeys.replyPages("post-1", "root-1", 15), { pages: [] });
    queryClient.setQueryData(threadSpoolKeys.replyPages("post-1", "other-parent", 15), {
      pages: [],
    });
    queryClient.setQueryData(
      threadSpoolKeys.rootPage({
        discussionId: "other-post",
        sortBy: "newest",
        page: 1,
        limit: 10,
        previewLimit: 3,
      }),
      rootResult([]),
    );
    const { result } = renderHook(
      () =>
        useCommentMutations({
          commentId: "reply-1",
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

    expect(adapter.delete).toHaveBeenCalledWith({ discussionId: "post-1", commentId: "reply-1" });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["comments", "post-1"],
    });
    expect(
      queryClient.getQueryState(
        threadSpoolKeys.rootPage({
          discussionId: "post-1",
          sortBy: "newest",
          page: 1,
          limit: 10,
          previewLimit: 3,
        }),
      )?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(
        threadSpoolKeys.rootPage({
          discussionId: "post-1",
          sortBy: "oldest",
          page: 2,
          limit: 10,
          previewLimit: 3,
        }),
      )?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(threadSpoolKeys.replyPages("post-1", "root-1", 15))?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(threadSpoolKeys.replyPages("post-1", "other-parent", 15))
        ?.isInvalidated,
    ).toBe(true);
    expect(
      queryClient.getQueryState(
        threadSpoolKeys.rootPage({
          discussionId: "other-post",
          sortBy: "newest",
          page: 1,
          limit: 10,
          previewLimit: 3,
        }),
      )?.isInvalidated,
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
      create: useSubmitComment(),
      other: useCommentMutations({ commentId: "root-1", onError }),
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

// Identical keys in distinct clients catch invalidation redirected to a replacement provider.
describe.each(["root", "reply", "edit", "delete"])("original mutation ownership: %s", (kind) => {
  it.each([false, true])(
    "uses the original adapter, client and callback after keyed remount (offline=%s)",
    async (offline) => {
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
          session={{ sessionKey: null, viewer: null }}
        >
          <DiscussionProvider value={discussionValue("A")}>{children}</DiscussionProvider>
        </CacheTestProvider>
      );
      const { result, rerender, unmount } = renderHook(
        () => ({
          create: useSubmitComment(),
          other: useCommentMutations({
            commentId: "original",
            parentId: "root-1",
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
          pending.resolve({ comment: rootComment.comment });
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
        onlineManager.setOnline(true);
        pending.resolve({ comment: rootComment.comment });
        await oldClient.resumePausedMutations();
        unmount();
        oldClient.clear();
        newClient.clear();
      }
    },
  );
});

it("completes a persisted write once its original refresh has landed", async () => {
  const refresh = deferred<RootCommentPage>();
  const adapter = createFakeAdapter({
    create: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
    getRootComments: vi.fn().mockReturnValue(refresh.promise),
  });
  const { queryClient, Wrapper } = createWrapper(adapter, "A");
  const key = threadSpoolKeys.rootPage({
    discussionId: "A",
    sortBy: "newest",
    page: 1,
    limit: 10,
    previewLimit: 3,
  });
  queryClient.setQueryData(key, rootResult([]));
  const onSuccess = vi.fn();
  const { result, unmount } = renderHook(
    () => {
      useQuery({
        queryKey: key,
        queryFn: () =>
          adapter.getRootComments({
            discussionId: "A",
            sortBy: "newest",
            page: 1,
            limit: 10,
            previewLimit: 3,
          }),
        staleTime: Infinity,
      });
      return useSubmitComment();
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
    await waitFor(() => expect(adapter.getRootComments).toHaveBeenCalledOnce());
    // Persisted, but the discussion does not show it yet: the submission stays
    // pending so the form never completes into a silent gap.
    expect(result.current.loading).toBe(true);
    expect(onSuccess).not.toHaveBeenCalled();
    await act(async () => {
      refresh.resolve(rootResult([rootComment], 1));
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(onSuccess).toHaveBeenCalledOnce();
  } finally {
    refresh.resolve(rootResult([], 1));
    unmount();
    queryClient.clear();
  }
});

it("completes a persisted write even when its refresh fails", async () => {
  const refresh = deferred<RootCommentPage>();
  const adapter = createFakeAdapter({
    create: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
    getRootComments: vi.fn().mockReturnValue(refresh.promise),
  });
  const { queryClient, Wrapper } = createWrapper(adapter, "A");
  const key = threadSpoolKeys.rootPage({
    discussionId: "A",
    sortBy: "newest",
    page: 1,
    limit: 10,
    previewLimit: 3,
  });
  queryClient.setQueryData(key, rootResult([]));
  const onSuccess = vi.fn();
  const onError = vi.fn();
  const { result, unmount } = renderHook(
    () => {
      useQuery({
        queryKey: key,
        queryFn: () =>
          adapter.getRootComments({
            discussionId: "A",
            sortBy: "newest",
            page: 1,
            limit: 10,
            previewLimit: 3,
          }),
        staleTime: Infinity,
      });
      return useSubmitComment();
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
        { onSuccess, onError },
      );
    });
    await waitFor(() => expect(adapter.getRootComments).toHaveBeenCalledOnce());
    // Persisted, but the discussion does not show it yet: the submission stays
    // pending so the form never completes into a silent gap.
    expect(result.current.loading).toBe(true);
    expect(onSuccess).not.toHaveBeenCalled();
    await act(async () => {
      refresh.reject(new Error("Read failed"));
    });
    // A read failure does not turn a persisted write into a failed submission.
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(onError).not.toHaveBeenCalled();
  } finally {
    unmount();
    queryClient.clear();
  }
});
