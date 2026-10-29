import { threadSpoolKeys } from "../queries";
import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import type { CommentCreateDraft, CommentView, ThreadSpoolAdapter } from "@/core/types";

export type SubmitCommentVariables = CommentCreateDraft | { draft: CommentCreateDraft };

interface SubmitCommentCallbacks {
  onSuccess?: (comment: CommentView) => void;
  onError?: (error: unknown) => void;
}

interface SubmitOperation extends SubmitCommentCallbacks {
  adapter: ThreadSpoolAdapter;
  queryClient: QueryClient;
  discussionId: string;
  draft: CommentCreateDraft;
}

export function useSubmitComment(discussionId: string) {
  const adapter = useThreadSpoolAdapter();
  const queryClient = useQueryClient();
  const mutation = useMutation<CommentView, unknown, SubmitOperation>({
    retry: false,
    throwOnError: false,
    mutationFn: operation => operation.adapter.create({ discussionId: operation.discussionId, draft: operation.draft }),
    onSuccess: async (data, operation) => {
      const { queryClient, discussionId, draft } = operation;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: threadSpoolKeys.comments(discussionId) }),
        ...(draft.parentId ? [queryClient.invalidateQueries({ queryKey: threadSpoolKeys.replyPrefix(discussionId, draft.parentId) })] : []),
      ]);
      // These callbacks update their original React state owners only. Unlike
      // observer notifications, they also survive Activity hiding. After a keyed
      // replacement React ignores the obsolete setters; effects own all timers.
      operation.onSuccess?.(data);
    },
    onError: (error, operation) => {
      console.error("Failed to post comment:", error);
      operation.onError?.(error);
    },
  });

  function operation(variables: SubmitCommentVariables, callbacks?: SubmitCommentCallbacks): SubmitOperation {
    return { adapter, queryClient, discussionId, draft: "draft" in variables ? variables.draft : variables, ...callbacks };
  }

  return {
    loading: mutation.isPending,
    submitComment: (variables: SubmitCommentVariables, callbacks?: SubmitCommentCallbacks) => mutation.mutate(operation(variables, callbacks)),
    submitCommentAsync: (variables: SubmitCommentVariables, callbacks?: SubmitCommentCallbacks) => mutation.mutateAsync(operation(variables, callbacks)),
    isSuccess: mutation.isSuccess,
    isError: mutation.isError,
    error: mutation.error,
    data: mutation.data,
  };
}
