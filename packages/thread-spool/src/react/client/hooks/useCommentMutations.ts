import { threadSpoolKeys } from "../queries";
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import type { CommentUpdateDraft, CommentView, ThreadSpoolAdapter } from "@/core/types";

export interface UseCommentMutationsOptions {
  commentId: string;
  discussionId?: string;
  parentId?: string;
  onSuccess?: (updatedComment?: CommentView) => void;
  onError?: (error: unknown) => void;
}

export type CommentMutationVariables = CommentUpdateDraft | { draft: CommentUpdateDraft };

interface WriteScope extends UseCommentMutationsOptions {
  discussionId: string;
  adapter: ThreadSpoolAdapter;
  queryClient: QueryClient;
}

async function refresh(scope: WriteScope) {
  await Promise.all([
    scope.queryClient.invalidateQueries({ queryKey: threadSpoolKeys.comments(scope.discussionId) }),
    ...(scope.parentId ? [scope.queryClient.invalidateQueries({ queryKey: threadSpoolKeys.replyPrefix(scope.discussionId, scope.parentId) })] : []),
  ]);
}

export function useCommentMutations({ commentId, discussionId = "", parentId, onSuccess, onError }: UseCommentMutationsOptions) {
  const adapter = useThreadSpoolAdapter();
  const queryClient = useQueryClient();
  const editMutation = useMutation<CommentView, unknown, { scope: WriteScope; draft: CommentUpdateDraft }>({
    retry: false,
    throwOnError: false,
    mutationFn: ({ scope, draft }) => scope.adapter.update({ commentId: scope.commentId, draft }),
    onSuccess: async (data, { scope }) => {
      await refresh(scope);
      scope.onSuccess?.(data);
    },
    onError: (error, { scope }) => {
      console.error("Failed to edit comment:", error);
      scope.onError?.(error);
    },
  });
  const deleteMutation = useMutation<void, unknown, WriteScope>({
    retry: false,
    throwOnError: false,
    mutationFn: scope => scope.adapter.delete({ commentId: scope.commentId }),
    onSuccess: async (_data, scope) => {
      await refresh(scope);
      scope.onSuccess?.();
    },
    onError: (error, scope) => {
      console.error("Failed to delete comment:", error);
      scope.onError?.(error);
    },
  });

  function scope(): WriteScope {
    return { adapter, queryClient, commentId, discussionId, parentId, onSuccess, onError };
  }
  function editOperation(variables: CommentMutationVariables) {
    return { scope: scope(), draft: "draft" in variables ? variables.draft : variables };
  }
  return {
    loading: editMutation.isPending || deleteMutation.isPending,
    editComment: (variables: CommentMutationVariables) => editMutation.mutate(editOperation(variables)),
    editCommentAsync: (variables: CommentMutationVariables) => editMutation.mutateAsync(editOperation(variables)),
    deleteComment: () => deleteMutation.mutate(scope()),
    deleteCommentAsync: () => deleteMutation.mutateAsync(scope()),
    isEditLoading: editMutation.isPending,
    isDeleteLoading: deleteMutation.isPending,
  };
}
