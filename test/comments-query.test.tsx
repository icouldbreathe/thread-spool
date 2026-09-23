import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ReplyBatcherProvider } from "@/react/client/context/ReplyBatcherContext";
import {
  useInfiniteReplies,
  usePaginatedComments,
} from "@/react/client/hooks/useCommentsQuery";
import { replyOne, replyTwo, rootComment } from "./fixtures/comments";

const { get } = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("@/react/client/hooks/useApiClient", () => ({
  useApiClient: () => ({ get }),
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  };
}

describe("usePaginatedComments", () => {
  it("requests the selected root page and maps the legacy response", async () => {
    get.mockResolvedValue({ comments: [rootComment], total_pages: 3 });

    const { result } = renderHook(
      () => usePaginatedComments("post-1", "desc", 2, 5),
      { wrapper: createWrapper() }
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(get).toHaveBeenCalledWith(
      "/api/comments?post_slug=post-1&order=desc&page=2&limit=5",
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
    expect(result.current.data).toEqual({
      comments: [expect.objectContaining({ id: "root-1" })],
      total_pages: 3,
    });
  });

  describe("useInfiniteReplies", () => {
    it("uses the batcher for page one and the normal paginated endpoint after it", async () => {
      get.mockImplementation((endpoint: string) => {
        if (endpoint.includes("parent_ids=")) {
          return Promise.resolve({ comments: [replyOne], total_pages: 2 });
        }

        return Promise.resolve({ comments: [replyTwo], total_pages: 2 });
      });
      const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
      });
      const Wrapper = ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>
          <ReplyBatcherProvider postId="post-1">{children}</ReplyBatcherProvider>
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
      expect(get.mock.calls[1]?.[0]).toContain(
        "parent_id=root-1&order=asc&page=2&limit=1"
      );
      expect(result.current.data?.pages[1]?.comments).toEqual([
        expect.objectContaining({ id: "reply-2" }),
      ]);
    });
  });
});
