import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { CommentListPage } from "@/core/types";
import { useCommentApi } from "../context/CommentApiContext";
import { NetworkError } from "@/core/errors";
import { useReplyBatcher } from "../context/ReplyBatcherContext";

// Paginated comments (top-level)
export function usePaginatedComments(
  postId: string,
  sortOrder: "asc" | "desc",
  page: number,
  limit = 10
) {
  const api = useCommentApi();

  return useQuery({
    queryKey: ["comments", postId, sortOrder, page, limit],
    queryFn: ({ signal }): Promise<CommentListPage> =>
      api.list({ postId, sortOrder, page, limit, signal }),
    staleTime: 30000, // Consider data fresh for 30 seconds
    placeholderData: previousData => previousData, // Keep previous data while loading
    throwOnError: error => error instanceof NetworkError,
  });
}

// Infinite scroll comments (replies)
export function useInfiniteReplies(
  postId: string,
  parentId: string,
  enabled: boolean,
  limit = 10,
  totalReplies?: number
) {
  const api = useCommentApi();
  const { loadReplies } = useReplyBatcher();

  return useInfiniteQuery({
    queryKey: ["replies", postId, parentId],
    queryFn: ({ pageParam = 1, signal }): Promise<CommentListPage> => {
      if (pageParam === 1) {
        return loadReplies(parentId, limit, totalReplies);
      }

      return api.list({
        postId,
        parentId,
        sortOrder: "asc",
        page: pageParam,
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
