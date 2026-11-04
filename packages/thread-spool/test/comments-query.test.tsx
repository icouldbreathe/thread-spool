import { QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpoolProvider } from "@/react/client/context/ThreadSpoolContext";
import { CacheTestProvider } from "./helpers/cache";
import { useViewerCommentPolicy } from "@/react/client/hooks/useViewerCommentPolicy";
import { ReplyBatcherProvider } from "@/react/client/context/ReplyBatcherContext";
import { useInfiniteReplies, usePaginatedComments } from "@/react/client/hooks/useCommentsQuery";
import type { CommentPage, ThreadSpoolAdapter } from "@/core/types";
import { replyOne, replyTwo, rootComment } from "./fixtures/comments";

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

function createWrapper(
  adapter: ThreadSpoolAdapter,
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }),
) {
  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <CacheTestProvider adapter={adapter} sessionKey={null} queryClient={queryClient}>
        {children}
      </CacheTestProvider>
    );
  };
}

describe("usePaginatedComments", () => {
  it.each([
    ["asc", "oldest"],
    ["desc", "newest"],
  ])("normalizes %s to the existing %s cache key and adapter sort", async (sort, normalized) => {
    const page = { comments: [rootComment], page: 2, totalPages: 3 };
    const adapter = createFakeAdapter({ list: vi.fn().mockResolvedValue(page) });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => usePaginatedComments("post-1", sort, 2, 5), {
      wrapper: createWrapper(adapter, queryClient),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(queryClient.getQueryData(["comments", "post-1", normalized, 2, 5])).toEqual(page);
    expect(queryClient.getQueryData(["comments", "post-1", sort, 2, 5])).toBeUndefined();
    expect(adapter.list).toHaveBeenCalledWith(expect.objectContaining({ sortBy: normalized }));
  });

  it("selects viewer policy by session key and reuses a fresh anonymous entry", async () => {
    const anonymous = { identity: null, canModerate: false, editWindowSeconds: 300 };
    const signedIn = {
      identity: { provider: "test", id: "viewer" },
      canModerate: true,
      editWindowSeconds: 600,
    };
    const adapter = createFakeAdapter({
      getViewerCommentPolicy: vi
        .fn()
        .mockResolvedValueOnce(anonymous)
        .mockResolvedValueOnce(signedIn),
    });
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    let sessionKey: string | null = null;
    const Wrapper = ({ children }: { children: ReactNode }) => (
      <CacheTestProvider adapter={adapter} sessionKey={sessionKey} queryClient={queryClient}>
        {children}
      </CacheTestProvider>
    );
    const { result, rerender } = renderHook(() => useViewerCommentPolicy(), { wrapper: Wrapper });
    await waitFor(() => expect(result.current.data).toEqual(anonymous));
    expect(queryClient.getQueryData(["viewerPolicy", null])).toEqual(anonymous);

    sessionKey = "signed-in";
    rerender();
    await waitFor(() => expect(result.current.data).toEqual(signedIn));
    expect(queryClient.getQueryData(["viewerPolicy", "signed-in"])).toEqual(signedIn);

    sessionKey = null;
    rerender();
    await waitFor(() => expect(result.current.data).toEqual(anonymous));
    expect(adapter.getViewerCommentPolicy).toHaveBeenCalledTimes(2);
  });

  it("requests the selected root page from the comment adapter", async () => {
    const adapter = createFakeAdapter({
      list: vi.fn().mockResolvedValue({
        comments: [rootComment],
        page: 2,
        totalPages: 3,
      }),
    });

    const { result } = renderHook(() => usePaginatedComments("post-1", "newest", 2, 5), {
      wrapper: createWrapper(adapter),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(adapter.list).toHaveBeenCalledWith(
      expect.objectContaining({
        discussionId: "post-1",
        sortBy: "newest",
        page: 2,
        limit: 5,
        signal: expect.any(AbortSignal),
      }),
    );
    expect(result.current.data).toEqual({
      comments: [
        expect.objectContaining({
          comment: expect.objectContaining({ id: "root-1" }),
        }),
      ],
      page: 2,
      totalPages: 3,
    });
  });

  describe("useInfiniteReplies", () => {
    it("uses the batcher for page one and the normal paginated call after it", async () => {
      const adapter = createFakeAdapter({
        listFirstRepliesBatch: vi.fn().mockResolvedValue({
          "root-1": { comments: [replyOne], page: 1, totalPages: 1 },
        }),
        list: vi.fn().mockResolvedValue({
          comments: [replyTwo],
          page: 2,
          totalPages: 2,
        }),
      });
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      const Wrapper = ({ children }: { children: ReactNode }) => (
        <CacheTestProvider adapter={adapter} sessionKey={null} queryClient={queryClient}>
          <ReplyBatcherProvider discussionId="post-1">{children}</ReplyBatcherProvider>
        </CacheTestProvider>
      );

      const { result } = renderHook(() => useInfiniteReplies("post-1", "root-1", true, 1, 2), {
        wrapper: Wrapper,
      });

      await waitFor(() => expect(result.current.visibleReplies).toHaveLength(1));
      expect(result.current.visibleReplies).toEqual([
        expect.objectContaining({
          comment: expect.objectContaining({ id: "reply-1" }),
        }),
      ]);

      await act(async () => {
        await result.current.loadMoreReplies();
      });

      await waitFor(() => expect(result.current.visibleReplies).toHaveLength(2));
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "post-1",
          parentId: "root-1",
          sortBy: "oldest",
          page: 2,
          limit: 1,
        }),
      );
      expect(result.current.visibleReplies.slice(1)).toEqual([
        expect.objectContaining({
          comment: expect.objectContaining({ id: "reply-2" }),
        }),
      ]);
    });
  });
});

describe("query failure policy", () => {
  it.each(["unavailable", "forbidden", "rate-limited", "unknown"])(
    "handles %s reads with bounded retries and terminal diagnostics",
    async (kind) => {
      const { OperationError } = await import("@/core/errors");
      const error =
        kind === "unknown"
          ? new Error("private detail")
          : new OperationError(kind as "unavailable" | "forbidden" | "rate-limited");
      const report = vi.spyOn(console, "error").mockImplementation(() => {});
      const adapter = createFakeAdapter({ list: vi.fn().mockRejectedValue(error) });
      const { result } = renderHook(() => usePaginatedComments("post-1", "newest", 1), {
        wrapper: ({ children }) => (
          <ThreadSpoolProvider adapter={adapter} sessionKey={null}>
            {children}
          </ThreadSpoolProvider>
        ),
      });
      await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 5000 });
      expect(adapter.list).toHaveBeenCalledTimes(kind === "unavailable" ? 3 : 1);
      expect(report).toHaveBeenCalledWith("Failed to load comments:", error);
    },
  );
  it("uses read retry defaults in isolated hook tests", async () => {
    const adapter = createFakeAdapter({ list: vi.fn().mockRejectedValue(new Error("unknown")) });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: 1, retryDelay: 0, throwOnError: true } },
    });
    const { result } = renderHook(() => usePaginatedComments("post-1", "newest", 1), {
      wrapper: createWrapper(adapter, queryClient),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(adapter.list).toHaveBeenCalledTimes(2);
  });
});

it("keeps reply errors local under a throwOnError default in isolated hook tests", async () => {
  const error = new Error("private replies detail");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = createFakeAdapter({ listFirstRepliesBatch: vi.fn().mockRejectedValue(error) });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, throwOnError: true } },
  });
  const { result } = renderHook(() => useInfiniteReplies("post-1", "root-1", true, 10), {
    wrapper: ({ children }) => (
      <CacheTestProvider adapter={adapter} sessionKey={null} queryClient={queryClient}>
        <ReplyBatcherProvider discussionId="post-1">{children}</ReplyBatcherProvider>
      </CacheTestProvider>
    ),
  });
  await waitFor(() => expect(result.current.hasReplyError).toBe(true));
  expect(result.current.replyError).toBe(error);
  expect(report).toHaveBeenCalledWith("Failed to load replies:", error);
});

it("reports an independent AbortError as a query failure", async () => {
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const error = new DOMException("cancelled", "AbortError");
  const adapter = createFakeAdapter({ list: vi.fn().mockRejectedValue(error) });
  const { result } = renderHook(() => usePaginatedComments("post-1", "newest", 1), {
    wrapper: createWrapper(adapter),
  });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(report).toHaveBeenCalledWith("Failed to load comments:", error);
});

it("lets TanStack cancel its signal without reporting a request failure", async () => {
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = createFakeAdapter({
    list: ({ signal }) =>
      new Promise<CommentPage>((_resolve, reject) => {
        if (!signal) throw new Error("Missing query signal");
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      }),
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result } = renderHook(() => usePaginatedComments("post-1", "newest", 1), {
    wrapper: createWrapper(adapter, queryClient),
  });
  await waitFor(() => expect(result.current.isFetching).toBe(true));
  await act(async () => {
    await queryClient.cancelQueries({ queryKey: ["comments", "post-1"] });
  });
  await waitFor(() => expect(result.current.fetchStatus).toBe("idle"));
  expect(result.current.isError).toBe(false);
  expect(report).not.toHaveBeenCalled();
});

it("keeps policy lookup failures local under throwOnError in isolated hook tests and logs their cause", async () => {
  const error = new Error("private policy detail");
  const report = vi.spyOn(console, "error").mockImplementation(() => {});
  const adapter = createFakeAdapter({ getViewerCommentPolicy: vi.fn().mockRejectedValue(error) });
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, throwOnError: true } },
  });
  const { result } = renderHook(() => useViewerCommentPolicy(), {
    wrapper: ({ children }) => (
      <CacheTestProvider adapter={adapter} sessionKey={null} queryClient={queryClient}>
        {children}
      </CacheTestProvider>
    ),
  });
  await waitFor(() => expect(result.current.isError).toBe(true));
  expect(result.current.data).toBeUndefined();
  expect(report).toHaveBeenCalledWith("Failed to load viewer policy:", error);
});

describe("configured comment freshness", () => {
  it.each([
    [undefined, 20_000, false],
    [undefined, 45_000, true],
    [60_000, 45_000, false],
    [0, 0, true],
  ])("applies stale time %s to roots and replies aged %i ms", async (staleTime, age, refetch) => {
    const rootPage = { comments: [rootComment], page: 1, totalPages: 1 };
    const replyPage = { comments: [replyOne], page: 1, totalPages: 1 };
    const adapter = createFakeAdapter({
      list: vi.fn().mockResolvedValue(rootPage),
      listFirstRepliesBatch: vi.fn().mockResolvedValue({ "root-1": replyPage }),
    });
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 123_000 } },
    });
    const updatedAt = Date.now() - age;
    queryClient.setQueryData(["comments", "post-1", "newest", 1, 10], rootPage, { updatedAt });
    queryClient.setQueryData(
      ["replies", "post-1", "root-1", 10],
      { pages: [replyPage], pageParams: [1] },
      { updatedAt },
    );
    const { result } = renderHook(
      () => {
        const roots = usePaginatedComments("post-1", "newest", 1);
        const replies = useInfiniteReplies("post-1", "root-1", true, 10);
        return { rootsFetching: roots.isFetching, repliesFetching: replies.isFetching };
      },
      {
        wrapper: ({ children }) => (
          <CacheTestProvider
            adapter={adapter}
            sessionKey={null}
            queryClient={queryClient}
            config={{ allowAnonymous: true, commentsStaleTimeMs: staleTime }}
          >
            <ReplyBatcherProvider discussionId="post-1">{children}</ReplyBatcherProvider>
          </CacheTestProvider>
        ),
      },
    );
    await waitFor(() => {
      expect(result.current.rootsFetching).toBe(false);
      expect(result.current.repliesFetching).toBe(false);
    });
    expect(adapter.list).toHaveBeenCalledTimes(refetch ? 1 : 0);
    expect(adapter.listFirstRepliesBatch).toHaveBeenCalledTimes(refetch ? 1 : 0);
  });
});
