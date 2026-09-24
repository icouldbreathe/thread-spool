import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { CommentApiProvider } from "@/react/client/context/CommentApiContext";
import { ReplyBatcherProvider } from "@/react/client/context/ReplyBatcherContext";
import {
  useInfiniteReplies,
  usePaginatedComments,
} from "@/react/client/hooks/useCommentsQuery";
import type { CommentApi } from "@/core/types";
import { replyOne, replyTwo, rootComment } from "./fixtures/comments";

function createFakeApi(overrides: Partial<CommentApi> = {}): CommentApi {
  return {
    list: vi.fn(),
    listFirstRepliesBatch: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    ...overrides,
  };
}

function createWrapper(api: CommentApi) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        <CommentApiProvider api={api}>{children}</CommentApiProvider>
      </QueryClientProvider>
    );
  };
}

describe("usePaginatedComments", () => {
  it("requests the selected root page from the comment api", async () => {
    const api = createFakeApi({
      list: vi.fn().mockResolvedValue({
        comments: [rootComment],
        totalPages: 3,
      }),
    });

    const { result } = renderHook(
      () => usePaginatedComments("post-1", "desc", 2, 5),
      { wrapper: createWrapper(api) }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(api.list).toHaveBeenCalledWith(
      expect.objectContaining({
        postId: "post-1",
        sortOrder: "desc",
        page: 2,
        limit: 5,
        signal: expect.any(AbortSignal),
      })
    );
    expect(result.current.data).toEqual({
      comments: [expect.objectContaining({ id: "root-1" })],
      totalPages: 3,
    });
  });

  describe("useInfiniteReplies", () => {
    it("uses the batcher for page one and the normal paginated call after it", async () => {
      const api = createFakeApi({
        listFirstRepliesBatch: vi.fn().mockResolvedValue({
          "root-1": { comments: [replyOne], totalPages: 1 },
        }),
        list: vi.fn().mockResolvedValue({
          comments: [replyTwo],
          totalPages: 2,
        }),
      });
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      const Wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          <CommentApiProvider api={api}>
            <ReplyBatcherProvider postId="post-1">
              {children}
            </ReplyBatcherProvider>
          </CommentApiProvider>
        </QueryClientProvider>
      );

      const { result } = renderHook(
        () => useInfiniteReplies("post-1", "root-1", true, 1, 2),
        { wrapper: Wrapper }
      );

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.data?.pages[0]?.comments).toEqual([
        expect.objectContaining({ id: "reply-1" }),
      ]);

      await act(async () => {
        await result.current.fetchNextPage();
      });

      await waitFor(() => expect(result.current.data?.pages).toHaveLength(2));
      expect(api.list).toHaveBeenCalledWith(
        expect.objectContaining({
          postId: "post-1",
          parentId: "root-1",
          sortOrder: "asc",
          page: 2,
          limit: 1,
        })
      );
      expect(result.current.data?.pages[1]?.comments).toEqual([
        expect.objectContaining({ id: "reply-2" }),
      ]);
    });
  });
});
