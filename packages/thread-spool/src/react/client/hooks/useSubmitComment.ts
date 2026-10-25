import { threadSpoolKeys } from "../queries";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { useThreadSpoolConfig } from "../context/ThreadSpoolContext";
import { clearDraft } from "../drafts";
import type { CommentCreateDraft, CommentView } from "@/core/types";
import { AppError } from "@/core/errors";

export type SubmitCommentVariables = CommentCreateDraft | { draft: CommentCreateDraft };

export function useSubmitComment(discussionId: string) {
  const adapter = useThreadSpoolAdapter();
  const queryClient = useQueryClient();
  const { draftsEnabled } = useThreadSpoolConfig();

  const mutation = useMutation<CommentView, Error, SubmitCommentVariables>({
    mutationFn: variables => {
      const draft = "draft" in variables ? variables.draft : variables;
      return adapter.create({
        discussionId,
        draft,
      });
    },
    onSuccess: async (_data, variables) => {
      const draft = "draft" in variables ? variables.draft : variables;
      clearDraft(discussionId, draftsEnabled);
      // Force refetch / invalidate relevant queries using parentId from the draft
      if (draft.parentId) {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: threadSpoolKeys.replyPage(discussionId, draft.parentId),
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
    },
  });

  return {
    loading: mutation.isPending,
    submitComment: mutation.mutate,
    submitCommentAsync: mutation.mutateAsync,
    isSuccess: mutation.isSuccess,
    isError: mutation.isError,
    error: mutation.error,
    data: mutation.data,
  };
}
