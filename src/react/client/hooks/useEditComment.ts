import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import type { CommentUpdateDraft, CommentView } from "@/core/types";
import {
  getErrorMessage,
  ValidationError,
  AuthError,
  AppError,
} from "@/core/errors";

export interface UseEditCommentOptions {
  commentId: string;
  discussionId?: string;
  parentId?: string;
  onSuccess?: (updatedComment?: CommentView) => void;
  onError?: (msg: string) => void;
}

export type EditCommentVariables = CommentUpdateDraft | { draft: CommentUpdateDraft };

export function useEditComment({
  commentId,
  discussionId = "",
  parentId,
  onSuccess,
  onError,
}: UseEditCommentOptions) {
  const adapter = useThreadSpoolAdapter();
  const queryClient = useQueryClient();

  const editMutation = useMutation<CommentView, Error, EditCommentVariables>({
    mutationFn: variables => {
      const draft = "draft" in variables ? variables.draft : variables;
      return adapter.update({ commentId, draft });
    },
    onSuccess: async data => {
      // Invalidate relevant queries to update UI
      if (parentId) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: ["replies", discussionId, parentId],
          }),
          queryClient.invalidateQueries({
            queryKey: ["comments", discussionId],
          }),
        ]);
      } else {
        await queryClient.invalidateQueries({
          queryKey: ["comments", discussionId],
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
    mutationFn: () => adapter.delete({ commentId }),
    onSuccess: async () => {
      // Refetch both queries - replies for the thread and comments for total_replies count
      await Promise.all([
        parentId
          ? queryClient.invalidateQueries({
              queryKey: ["replies", discussionId, parentId],
            })
          : Promise.resolve(),
        queryClient.invalidateQueries({
          queryKey: ["comments", discussionId],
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
    editCommentAsync: editMutation.mutateAsync,
    deleteComment: deleteMutation.mutate,
    deleteCommentAsync: deleteMutation.mutateAsync,
    isEditLoading: editMutation.isPending,
    isDeleteLoading: deleteMutation.isPending,
  };
}
