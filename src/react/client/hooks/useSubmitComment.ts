import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCommentApi } from "../context/CommentApiContext";
import type { Comment } from "@/core/types";
import { AppError } from "@/core/errors";

export function useSubmitComment(postId: string) {
  const api = useCommentApi();
  const queryClient = useQueryClient();

  const mutation = useMutation<
    Comment,
    Error,
    {
      input: string;
      displayName: string;
      parentId?: string | null;
    }
  >({
    mutationFn: ({ input, displayName, parentId }) =>
      api.create({
        postId,
        markdown: input.trim(),
        displayName: displayName.trim(),
        parentId: parentId ?? null,
      }),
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
