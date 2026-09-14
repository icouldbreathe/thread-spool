import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { Comment } from "@/core/types";
import {
  isCommentsApiResponse,
  API_ENDPOINTS,
  toCommentsApiResponse,
} from "../utils/api";
import { useApiClient } from "./useApiClient";
import { NetworkError } from "@/core/errors";
import { useReplyBatcher } from "../context/ReplyBatcherContext";

interface CommentsResponse {
  comments: Comment[];
  total_pages: number;
}

// Paginated comments (top-level)
export function usePaginatedComments(
  postId: string,
  sortOrder: "asc" | "desc",
  page: number,
  limit = 10
) {
  const { get } = useApiClient();

  return useQuery({
    queryKey: ["comments", postId, sortOrder, page, limit],
    queryFn: async ({ signal }): Promise<CommentsResponse> => {
      const queryParams = new URLSearchParams({
        post_slug: postId,
        order: sortOrder,
        page: String(page),
        limit: String(limit),
      });

      const data = await get(`${API_ENDPOINTS.comments}?${queryParams}`, {
        signal,
      });

      if (!isCommentsApiResponse(data)) {
        throw new Error("Invalid response format");
      }

      const response = toCommentsApiResponse(data);

      return {
        comments: response.comments ?? [],
        total_pages: response.total_pages || 1,
      };
    },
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
  const { get } = useApiClient();
  const { loadReplies } = useReplyBatcher();

  return useInfiniteQuery({
    queryKey: ["replies", postId, parentId],
    queryFn: async ({ pageParam = 1, signal }): Promise<CommentsResponse> => {
      if (pageParam === 1) {
        return loadReplies(parentId, limit, totalReplies);
      }

      const queryParams = new URLSearchParams({
        post_slug: postId,
        parent_id: parentId,
        order: "asc",
        page: String(pageParam),
        limit: String(limit),
      });

      const data = await get(`${API_ENDPOINTS.comments}?${queryParams}`, {
        signal,
      });

      if (!isCommentsApiResponse(data)) {
        throw new Error("Invalid response format");
      }

      const response = toCommentsApiResponse(data);

      return {
        comments: response.comments ?? [],
        total_pages: response.total_pages || 1,
      };
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const nextPage = allPages.length + 1;

      if (lastPage.comments.length < limit) return undefined;

      if (totalReplies !== undefined) {
        const calculatedTotalPages = Math.ceil(totalReplies / limit);
        if (nextPage <= calculatedTotalPages) return nextPage;
      }

      return nextPage <= lastPage.total_pages ? nextPage : undefined;
    },
    enabled,
    staleTime: 30000,
    gcTime: 0,
    refetchOnMount: true,
    throwOnError: error => error instanceof NetworkError,
  });
}
