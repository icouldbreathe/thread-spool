import { threadSpoolKeys } from "../queries";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import type { CommentUpdateDraft, CommentView } from "@/core/types";

export interface UseCommentMutationsOptions {
  commentId: string;
  discussionId?: string;
  parentId?: string;
  onSuccess?: (updatedComment?: CommentView) => void;
  onError?: (error: unknown) => void;
}

export type CommentMutationVariables = CommentUpdateDraft | { draft: CommentUpdateDraft };

export function useCommentMutations({
  commentId,
  discussionId = "",
  parentId,
  onSuccess,
  onError,
}: UseCommentMutationsOptions) {
  const adapter = useThreadSpoolAdapter();
  const queryClient = useQueryClient();

  const editMutation = useMutation<CommentView, unknown, CommentMutationVariables>({
    retry: false,
    throwOnError: false,
    mutationFn: variables => {
      const draft = "draft" in variables ? variables.draft : variables;
      return adapter.update({ commentId, draft });
    },
    onSuccess: async data => {
      // Invalidate relevant queries to update UI
      if (parentId) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: threadSpoolKeys.replyPage(discussionId, parentId),
          }),
          queryClient.invalidateQueries({
            queryKey: threadSpoolKeys.comments(discussionId),
          }),
        ]);
      } else {
        await queryClient.invalidateQueries({
          queryKey: threadSpoolKeys.comments(discussionId),
        });
      }
      if (onSuccess) onSuccess(data);
    },
    onError: err => {
      console.error("Failed to edit comment:", err);
      onError?.(err);
    },
  });

  const deleteMutation = useMutation<void, unknown>({
    retry: false,
    throwOnError: false,
    mutationFn: () => adapter.delete({ commentId }),
    onSuccess: async () => {
      // Refetch both queries - replies for the thread and comments for total_replies count
      await Promise.all([
        parentId
          ? queryClient.invalidateQueries({
              queryKey: threadSpoolKeys.replyPage(discussionId, parentId),
            })
          : Promise.resolve(),
        queryClient.invalidateQueries({
          queryKey: threadSpoolKeys.comments(discussionId),
        }),
      ]);
      if (onSuccess) onSuccess();
    },
    onError: err => {
      console.error("Failed to delete comment:", err);
      onError?.(err);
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
