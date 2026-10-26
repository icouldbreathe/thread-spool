import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { CommentPage, CommentSortBy } from "@/core/types";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { useEffect } from "react";
import { useReplyBatcher } from "../context/ReplyBatcherContext";
import { useThreadSpoolConfig } from "../context/ThreadSpoolContext";
import { commentPageOptions, threadSpoolKeys } from "../queries";

// Paginated comments (top-level)
export function usePaginatedComments(
  discussionId: string,
  sortBy: CommentSortBy,
  page: number,
  limit = 10
) {
  const adapter = useThreadSpoolAdapter();
  const { commentsStaleTimeMs } = useThreadSpoolConfig();

  const query = useQuery({
    ...commentPageOptions(adapter, { discussionId, sortBy, page, limit }, commentsStaleTimeMs),
    placeholderData: previousData => previousData, // Keep previous data while loading
    throwOnError: false,
  });
  const { error, isError, errorUpdatedAt } = query;
  useEffect(() => {
    if (!isError) return;
    console.error("Failed to load comments:", error);
  }, [error, isError, errorUpdatedAt]);
  return query;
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
  const { commentsStaleTimeMs } = useThreadSpoolConfig();
  const batcher = useReplyBatcher();

  const query = useInfiniteQuery<CommentPage, unknown>({
    queryKey: threadSpoolKeys.replyPage(discussionId, parentId),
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
    staleTime: commentsStaleTimeMs,
    gcTime: 0,
    refetchOnMount: true,
    throwOnError: false,
  });
  const { error, isError, errorUpdatedAt } = query;
  useEffect(() => {
    if (!isError) return;
    console.error("Failed to load replies:", error);
  }, [error, isError, errorUpdatedAt]);
  return query;
}
