import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  API_ENDPOINTS,
  isCommentApiResponse,
  toCommentApiResponse,
} from "../utils/api";
import { useApiClient } from "./useApiClient";
import type { CommentApiResponse } from "@/core/types";
import { AppError } from "@/core/errors";

export function useSubmitComment(postId: string) {
  const { post } = useApiClient();
  const queryClient = useQueryClient();

  const mutation = useMutation<
    CommentApiResponse,
    Error,
    {
      input: string;
      displayName: string;
      parentId?: string | null;
    }
  >({
    mutationFn: async ({ input, displayName, parentId }) => {
      const data = await post(API_ENDPOINTS.comments, {
        post_slug: postId,
        content_markdown: input.trim(),
        display_name: displayName.trim(),
        parent_id: parentId ?? null,
      });

      if (!isCommentApiResponse(data)) {
        throw new Error("Invalid API response format");
      }

      return toCommentApiResponse(data);
    },
    onSuccess: async (data, variables) => {
      localStorage.removeItem("commentDraft");
      // Force refetch relevant queries using the parentId from variables
      if (variables.parentId) {
        // Refetch both the replies AND the parent comments to update total_replies count
        await Promise.all([
          queryClient.refetchQueries({
            queryKey: ["replies", postId, variables.parentId],
            type: "active",
          }),
          queryClient.refetchQueries({
            queryKey: ["comments", postId],
            type: "active",
          }),
        ]);
      } else {
        await queryClient.invalidateQueries({
          queryKey: ["comments", postId],
        });
      }
      if (import.meta.env.DEV) {
        console.log("Comment posted successfully:", data);
      }
    },
    onError: err => {
      const message =
        err instanceof AppError
          ? err.userFriendlyMessage
          : "An unexpected error occurred";
      const retryable = err instanceof AppError ? err.retryable : true;

      console.error("Failed to post comment:", {
        message,
        retryable,
      });
      // Could show toast notification here
    },
  });

  return {
    loading: mutation.isPending,
    submitComment: mutation.mutate,
    isSuccess: mutation.isSuccess,
    isError: mutation.isError,
  };
}
