// @vitest-environment node
import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { prefetchThreadSpoolQueries } from "@/react/client/ssr/prefetchThreadSpool";
import type { ThreadSpoolAdapter } from "@/core/types";

describe("SSR comment freshness", () => {
  it.each([
    [undefined, 20_000, 1],
    [undefined, 45_000, 2],
    [60_000, 45_000, 1],
    [0, 0, 2],
  ])("uses configured stale time %s when prefetching cached comments aged %i ms", async (staleTime, age, calls) => {
    const page = { comments: [], page: 1, totalPages: 1 };
    const adapter: ThreadSpoolAdapter = {
      list: vi.fn().mockResolvedValue(page),
      listFirstRepliesBatch: vi.fn(),
      getViewerCommentPolicy: vi.fn().mockResolvedValue({ identity: null, canModerate: false, editWindowSeconds: 300 }),
      create: vi.fn(), update: vi.fn(), delete: vi.fn(),
    };
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const props = {
      adapter, discussionId: "post-1",
      config: { allowAnonymous: true, commentsStaleTimeMs: staleTime },
    };
    await prefetchThreadSpoolQueries(queryClient, props);
    queryClient.setQueryData(["comments", "post-1", "newest", 1, 10], page, { updatedAt: Date.now() - age });
    await prefetchThreadSpoolQueries(queryClient, props);
    expect(adapter.list).toHaveBeenCalledTimes(calls);
    queryClient.clear();
  });
});
