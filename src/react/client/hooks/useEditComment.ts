import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCommentApi } from "../context/CommentApiContext";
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
  const api = useCommentApi();
  const queryClient = useQueryClient();

  const editMutation = useMutation<Comment, Error, { input: string }>({
    mutationFn: ({ input }) =>
      api.update({ commentId, markdown: input.trim() }),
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
    mutationFn: () => api.delete({ commentId }),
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
