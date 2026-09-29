import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { CommentPage } from "@/core/types";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { NetworkError } from "@/core/errors";
import { useReplyBatcher } from "../context/ReplyBatcherContext";

// Paginated comments (top-level)
export function usePaginatedComments(
  discussionId: string,
  sortBy: "newest" | "oldest" | (string & {}),
  page: number,
  limit = 10
) {
  const adapter = useThreadSpoolAdapter();

  const normalizedSortBy =
    sortBy === "desc" ? "newest" : sortBy === "asc" ? "oldest" : sortBy;

  return useQuery<CommentPage, Error>({
    queryKey: ["comments", discussionId, normalizedSortBy, page, limit],
    queryFn: ({ signal }): Promise<CommentPage> =>
      adapter.list({
        discussionId,
        sortBy: normalizedSortBy,
        page,
        limit,
        signal,
      }),
    staleTime: 30000, // Consider data fresh for 30 seconds
    placeholderData: previousData => previousData, // Keep previous data while loading
    throwOnError: error => error instanceof NetworkError,
  });
}

// Infinite scroll comments (replies)
export function useInfiniteReplies(
  discussionId: string,
  parentId: string,
  enabled: boolean,
  limit = 10,
  totalReplies?: number
) {
  const adapter = useThreadSpoolAdapter();
  const batcher = useReplyBatcher();

  return useInfiniteQuery<CommentPage, Error>({
    queryKey: ["replies", discussionId, parentId],
    queryFn: ({ pageParam = 1, signal }): Promise<CommentPage> => {
      const page = typeof pageParam === "number" ? pageParam : 1;
      if (page === 1) {
        return (batcher.fetchFirstPage ?? batcher.loadReplies)(
          parentId,
          limit,
          totalReplies
        );
      }

      return adapter.list({
        discussionId,
        parentId,
        sortBy: "oldest",
        page,
        limit,
        signal,
      });
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const nextPage = allPages.length + 1;

      if (lastPage.comments.length < limit) return undefined;

      if (totalReplies !== undefined) {
        const calculatedTotalPages = Math.ceil(totalReplies / limit);
        if (nextPage <= calculatedTotalPages) return nextPage;
      }

      return nextPage <= lastPage.totalPages ? nextPage : undefined;
    },
    enabled,
    staleTime: 30000,
    gcTime: 0,
    refetchOnMount: true,
    throwOnError: error => error instanceof NetworkError,
  });
}
