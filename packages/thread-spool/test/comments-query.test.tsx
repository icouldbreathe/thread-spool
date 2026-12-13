import { QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { CacheTestProvider } from "./helpers/cache";
import { ThreadSpoolProvider } from "@/react/ThreadSpoolProvider";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import { useViewer } from "@/react/client/hooks/useViewer";
import { makeViewer } from "./helpers/viewer";
import { useRootComments } from "@/react/client/hooks/useRootComments";
import { useReplies } from "@/react/client/hooks/useReplies";
import { rootCommentsOptions, repliesOptions, threadSpoolKeys } from "@/react/client/queries";
import type { ThreadSpoolAdapter, ThreadSpoolConfig, RootCommentPage } from "@/core/types";
import { ThreadSpoolError, type ThreadSpoolErrorCode } from "@/core/errors";
import { commentNode, rootResult, rootComment, replyOne } from "./fixtures/comments";
import { lifecycleAdapter } from "./helpers/lifecycle";

const discussion = {
  discussionId: "post-1",
};

function wrapper(
  adapter: ThreadSpoolAdapter,
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  config?: ThreadSpoolConfig,
) {
  return ({ children }: { children: ReactNode }) => (
    <CacheTestProvider
      adapter={adapter}
      session={{ sessionKey: null, user: null }}
      queryClient={client}
      config={config}
    >
      <DiscussionProvider value={discussion}>{children}</DiscussionProvider>
    </CacheTestProvider>
  );
}

it.each(["newest", "oldest", "supported-custom"])(
  "forwards deliberate root sort %s with configured limits and section identity",
  async (sort) => {
    const adapter = lifecycleAdapter({
      getRootComments: vi.fn().mockResolvedValue(rootResult([rootComment], 2, 24)),
    });
    const { result } = renderHook(() => useRootComments(sort, 2), {
      wrapper: wrapper(adapter, undefined, {
        allowAnonymous: true,
        commentsPerPage: 5,
        replyPreviewSize: 2,
      }),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(adapter.getRootComments).toHaveBeenCalledWith(
      expect.objectContaining({
        discussionId: "post-1",
        sortBy: sort,
        page: 2,
        limit: 5,
        previewLimit: 2,
        signal: expect.any(AbortSignal),
      }),
    );
  },
);

it("keeps result-changing preview sizes in distinct root entries", async () => {
  const adapter = lifecycleAdapter();
  const client = new QueryClient();
  const base = { discussionId: "A", sortBy: "newest", page: 1, limit: 10, previewLimit: 3 };

  await client.fetchQuery(rootCommentsOptions(adapter, base, 30000));
  await client.fetchQuery(rootCommentsOptions(adapter, { ...base, previewLimit: 0 }, 30000));

  expect(adapter.getRootComments).toHaveBeenCalledTimes(2);
  client.clear();
});

it("selects the viewer by session and discussion and reuses a fresh anonymous entry", async () => {
  const guest = makeViewer({ windowSeconds: 300 });
  const signedIn = makeViewer({ moderator: true, windowSeconds: 300 });
  const adapter = lifecycleAdapter({
    getViewer: vi.fn().mockResolvedValueOnce(guest).mockResolvedValueOnce(signedIn),
  });
  let sessionKey: string | null = null;
  const client = new QueryClient();
  const Wrapper = ({ children }: { children: ReactNode }) => (
    <CacheTestProvider adapter={adapter} session={{ sessionKey, user: null }} queryClient={client}>
      <DiscussionProvider value={{ discussionId: "A" }}>{children}</DiscussionProvider>
    </CacheTestProvider>
  );
  const { result, rerender } = renderHook(() => useViewer(), { wrapper: Wrapper });

  await waitFor(() => expect(result.current.data).toEqual(guest));
  sessionKey = "signed-in";
  rerender();
  await waitFor(() => expect(result.current.data).toEqual(signedIn));
  sessionKey = null;
  rerender();
  await waitFor(() => expect(result.current.data).toEqual(guest));

  expect(adapter.getViewer).toHaveBeenCalledTimes(2);
  expect(adapter.getRootComments).not.toHaveBeenCalled();
  client.clear();
});

describe("read failures", () => {
  it.each<ThreadSpoolErrorCode | "unknown">([
    "unavailable",
    "forbidden",
    "rate-limited",
    "invalid-continuation",
    "unknown",
  ])(
    "handles %s with bounded retries and original diagnostics",
    async (kind) => {
      const failure = kind === "unknown" ? new Error("private detail") : new ThreadSpoolError(kind);
      const report = vi.spyOn(console, "error").mockImplementation(() => {});
      const adapter = lifecycleAdapter({ getRootComments: vi.fn().mockRejectedValue(failure) });
      const { result } = renderHook(() => useRootComments("newest", 1), {
        wrapper: ({ children }) => (
          <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, user: null }}>
            <DiscussionProvider value={discussion}>{children}</DiscussionProvider>
          </ThreadSpoolProvider>
        ),
      });
      await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 5000 });
      expect(adapter.getRootComments).toHaveBeenCalledTimes(kind === "unavailable" ? 3 : 1);
      expect(report).toHaveBeenCalledWith("Failed to load comments:", failure);
    },
    10000,
  );

  it("keeps root and reply failures local under an internal throwOnError default", async () => {
    const failure = new DOMException("independent abort", "AbortError");
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = lifecycleAdapter({
      getRootComments: vi.fn().mockRejectedValue(failure),
      getReplies: vi.fn().mockRejectedValue(failure),
    });
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, throwOnError: true } },
    });
    const { result } = renderHook(
      () => ({
        roots: useRootComments("newest", 1),
        replies: useReplies({
          parentId: "root-1",
          preview: null,
          directReplyCount: 1,
          active: true,
        }),
      }),
      { wrapper: wrapper(adapter, client) },
    );
    await act(() => result.current.replies.reveal());
    await waitFor(() => expect(result.current.roots.isError).toBe(true));
    expect(result.current.replies.hasError).toBe(true);
    expect(result.current.replies.error).toBe(failure);
    expect(report).toHaveBeenCalledWith("Failed to load replies:", failure);
    client.clear();
  });

  it("lets TanStack cancel its consumed signal without reporting a failure", async () => {
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = lifecycleAdapter({
      getRootComments: ({ signal }) =>
        new Promise<RootCommentPage>((_resolve, reject) => {
          if (!signal) throw new Error("Missing signal");
          signal.addEventListener("abort", () => reject(signal.reason), { once: true });
        }),
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const { result } = renderHook(() => useRootComments("newest", 1), {
      wrapper: wrapper(adapter, client),
    });
    await waitFor(() => expect(result.current.isFetching).toBe(true));
    await act(() => client.cancelQueries({ queryKey: threadSpoolKeys.comments("post-1") }));
    await waitFor(() => expect(result.current.fetchStatus).toBe("idle"));
    expect(result.current.isError).toBe(false);
    expect(report).not.toHaveBeenCalled();
    client.clear();
  });

  it("keeps viewer failures local with their original diagnostics", async () => {
    const failure = new Error("private viewer");
    const report = vi.spyOn(console, "error").mockImplementation(() => {});
    const adapter = lifecycleAdapter({
      getViewer: vi.fn().mockRejectedValue(failure),
    });
    const { result } = renderHook(() => useViewer(), {
      wrapper: ({ children }) => (
        <ThreadSpoolProvider adapter={adapter} session={{ sessionKey: null, user: null }}>
          <DiscussionProvider value={{ discussionId: "A" }}>{children}</DiscussionProvider>
        </ThreadSpoolProvider>
      ),
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(report).toHaveBeenCalledWith("Failed to load viewer:", failure);
  });
});

it.each([
  [undefined, 20000, false],
  [undefined, 45000, true],
  [60000, 45000, false],
  [0, 0, true],
] as const)("respects configured freshness %s at age %s", async (staleTime, age, refetch) => {
  const page = rootResult([rootComment]);
  const slice = { items: [commentNode(replyOne)], continuation: null };

  const adapter = lifecycleAdapter({
    getRootComments: vi.fn().mockResolvedValue(page),
    getReplies: vi.fn().mockResolvedValue(slice),
  });
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 123000 } },
  });
  client.setQueryData(
    rootCommentsOptions(
      adapter,
      {
        discussionId: "post-1",
        sortBy: "newest",
        page: 1,
        limit: THREAD_SPOOL_DEFAULTS.commentsPerPage,
        previewLimit: 3,
      },
      30000,
    ).queryKey,
    page,
    { updatedAt: Date.now() - age },
  );
  client.setQueryData(
    repliesOptions(adapter, "post-1", "root-1", 15, 30000).queryKey,
    { pages: [slice], pageParams: [undefined] },
    { updatedAt: Date.now() - age },
  );
  const { result } = renderHook(
    () => ({
      roots: useRootComments("newest", 1),
      replies: useReplies({ parentId: "root-1", preview: null, directReplyCount: 1, active: true }),
    }),
    { wrapper: wrapper(adapter, client, { allowAnonymous: true, commentsStaleTimeMs: staleTime }) },
  );
  await act(() => result.current.replies.reveal());
  await waitFor(() => {
    expect(result.current.roots.isFetching).toBe(false);
    expect(result.current.replies.isFetching).toBe(false);
  });
  expect(adapter.getRootComments).toHaveBeenCalledTimes(refetch ? 1 : 0);
  expect(adapter.getReplies).toHaveBeenCalledTimes(refetch ? 1 : 0);
  client.clear();
});
