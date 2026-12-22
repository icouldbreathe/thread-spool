import { QueryClient } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { CacheTestProvider } from "../helpers/cache";
import { DiscussionProvider } from "@/react/client/context/DiscussionContext";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import { useRootComments } from "@/react/client/hooks/useRootComments";
import { useReplies } from "@/react/client/hooks/useReplies";
import { rootCommentsOptions, repliesOptions } from "@/react/client/queries";
import type { ThreadSpoolAdapter, ThreadSpoolConfig } from "@/core/types";
import { commentNode, rootResult, rootComment, replyOne } from "../fixtures/comments";
import { lifecycleAdapter } from "../helpers/lifecycle";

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

it("keeps result-changing preview sizes in distinct root entries", async () => {
  const adapter = lifecycleAdapter();
  const client = new QueryClient();
  const base = { discussionId: "A", sortBy: "newest", page: 1, limit: 10, previewLimit: 3 };

  await client.fetchQuery(rootCommentsOptions(adapter, base, 30000));
  await client.fetchQuery(rootCommentsOptions(adapter, { ...base, previewLimit: 0 }, 30000));

  expect(adapter.getRoots).toHaveBeenCalledTimes(2);

  client.clear();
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
    getRoots: vi.fn().mockResolvedValue(page),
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

  expect(adapter.getRoots).toHaveBeenCalledTimes(refetch ? 1 : 0);
  expect(adapter.getReplies).toHaveBeenCalledTimes(refetch ? 1 : 0);

  client.clear();
});
