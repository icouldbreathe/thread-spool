import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ThreadSpoolAdapterProvider } from "@/react/client/context/ThreadSpoolAdapterContext";
import { ReplyBatcherProvider } from "@/react/client/context/ReplyBatcherContext";
import {
  useInfiniteReplies,
  usePaginatedComments,
} from "@/react/client/hooks/useCommentsQuery";
import type { ThreadSpoolAdapter } from "@/core/types";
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

function createWrapper(adapter: ThreadSpoolAdapter) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <ThreadSpoolAdapterProvider adapter={adapter}>{children}</ThreadSpoolAdapterProvider>
      </QueryClientProvider>
    );
  };
}

describe("usePaginatedComments", () => {
  it("requests the selected root page from the comment adapter", async () => {
    const adapter = createFakeAdapter({
      list: vi.fn().mockResolvedValue({
        comments: [rootComment],
        page: 2,
        totalPages: 3,
      }),
    });

    const { result } = renderHook(
      () => usePaginatedComments("post-1", "newest", 2, 5),
      { wrapper: createWrapper(adapter) }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(adapter.list).toHaveBeenCalledWith(
      expect.objectContaining({
        discussionId: "post-1",
        sortBy: "newest",
        page: 2,
        limit: 5,
        signal: expect.any(AbortSignal),
      })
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
        <QueryClientProvider client={queryClient}>
          <ThreadSpoolAdapterProvider adapter={adapter}>
            <ReplyBatcherProvider discussionId="post-1">
              {children}
            </ReplyBatcherProvider>
          </ThreadSpoolAdapterProvider>
        </QueryClientProvider>
      );

      const { result } = renderHook(
        () => useInfiniteReplies("post-1", "root-1", true, 1, 2),
        { wrapper: Wrapper }
      );

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data?.pages[0]?.comments).toEqual([
        expect.objectContaining({
          comment: expect.objectContaining({ id: "reply-1" }),
        }),
      ]);

      await act(async () => {
        await result.current.fetchNextPage();
      });

      await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
      expect(adapter.list).toHaveBeenCalledWith(
        expect.objectContaining({
          discussionId: "post-1",
          parentId: "root-1",
          sortBy: "oldest",
          page: 2,
          limit: 1,
        })
      );
      expect(result.current.data?.pages[1]?.comments).toEqual([
        expect.objectContaining({
          comment: expect.objectContaining({ id: "reply-2" }),
        }),
      ]);
    });
  });
});
