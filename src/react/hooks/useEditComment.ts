import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  API_ENDPOINTS,
  isCommentApiResponse,
  toCommentApiResponse,
} from "../utils/api";
import { useApiClient } from "./useApiClient";
import type { Comment } from "@/core/types";
import {
  getErrorMessage,
  ValidationError,
  AuthError,
  AppError,
} from "@/core/errors";

interface UseEditCommentOptions {
  commentId: string;
  postId: string;
  parentId?: string;
  onSuccess?: (updatedComment?: Comment) => void;
  onError?: (msg: string) => void;
}

export function useEditComment({
  commentId,
  postId,
  parentId,
  onSuccess,
  onError,
}: UseEditCommentOptions) {
  const { put, del } = useApiClient();
  const queryClient = useQueryClient();

  const editMutation = useMutation<
    Comment | undefined,
    Error,
    { input: string }
  >({
    mutationFn: async ({ input }) => {
      const data = await put(`${API_ENDPOINTS.comments}`, {
        id: commentId,
        content_markdown: input.trim(),
      });

      if (!isCommentApiResponse(data)) {
        throw new Error("Invalid API response format");
      }

      return toCommentApiResponse(data).comment;
    },
    onSuccess: async data => {
      // Refetch relevant queries to update UI
      if (parentId) {
        await queryClient.invalidateQueries({
          queryKey: ["replies", postId, parentId],
        });
      } else {
        await queryClient.invalidateQueries({
          queryKey: ["comments", postId],
        });
      }
      if (onSuccess) onSuccess(data);
    },
    onError: err => {
      let message = "Failed to edit comment. Please try again.";

      if (err instanceof AuthError) {
        message = "You must sign in to edit this comment";
      } else if (err instanceof ValidationError) {
        message = getErrorMessage(err);
      } else if (err instanceof AppError) {
        message = err.userFriendlyMessage;
      } else {
        message = getErrorMessage(err);
      }

      if (onError) onError(message);
    },
  });

  const deleteMutation = useMutation<void, Error>({
    mutationFn: async () => {
      await del(`${API_ENDPOINTS.comments}`, { id: commentId });
    },
    onSuccess: async () => {
      // Refetch both queries - replies for the thread and comments for total_replies count
      await Promise.all([
        parentId
          ? queryClient.invalidateQueries({
              queryKey: ["replies", postId, parentId],
            })
          : Promise.resolve(),
        queryClient.invalidateQueries({
          queryKey: ["comments", postId],
        }),
      ]);
      if (onSuccess) onSuccess();
    },
    onError: err => {
      let message = "Failed to delete comment. Please try again.";

      if (err instanceof AuthError) {
        message = "You must sign in to delete this comment";
      } else if (err instanceof ValidationError) {
        message = getErrorMessage(err);
      } else if (err instanceof AppError) {
        message = err.userFriendlyMessage;
      } else {
        message = getErrorMessage(err);
      }

      if (onError) onError(message);
    },
  });

  return {
    loading: editMutation.isPending || deleteMutation.isPending,
    editComment: editMutation.mutate,
    deleteComment: deleteMutation.mutate,
    isEditLoading: editMutation.isPending,
    isDeleteLoading: deleteMutation.isPending,
  };
}
