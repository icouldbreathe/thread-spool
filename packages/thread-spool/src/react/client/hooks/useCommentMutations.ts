import { useDiscussionId } from "../context/DiscussionContext";
import { useMutation } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { invalidateDiscussionComments } from "../queries";
import type { CommentUpdateDraft } from "@/core/models/commentDraft";

interface CommentMutationCallbacks {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

export interface UseCommentMutationsOptions extends CommentMutationCallbacks {
  commentId: string;
  parentId?: string;
}

interface EditSubmission extends UseCommentMutationsOptions {
  discussionId: string;
  draft: CommentUpdateDraft;
}

type DeleteSubmission = UseCommentMutationsOptions & { discussionId: string };

export function useCommentMutations({
  commentId,
  parentId,
  onSuccess,
  onError,
}: UseCommentMutationsOptions) {
  const discussionId = useDiscussionId();
  const adapter = useThreadSpoolAdapter();
  const editMutation = useMutation<void, unknown, EditSubmission>({
    retry: false,
    throwOnError: false,
    mutationFn: (submission) =>
      adapter.update({
        discussionId: submission.discussionId,
        commentId: submission.commentId,
        draft: submission.draft,
      }),
    // As with a new comment, the edit completes once the discussion shows it.
    onSuccess: async (_data, submission, _result, { client }) => {
      await invalidateDiscussionComments(client, submission.discussionId);
      submission.onSuccess?.();
    },
    onError: (error, submission) => {
      console.error("Failed to edit comment:", error);
      submission.onError?.(error);
    },
  });
  const deleteMutation = useMutation<void, unknown, DeleteSubmission>({
    retry: false,
    throwOnError: false,
    mutationFn: (submission) =>
      adapter.delete({
        discussionId: submission.discussionId,
        commentId: submission.commentId,
      }),
    onSuccess: async (_data, submission, _result, { client }) => {
      await invalidateDiscussionComments(client, submission.discussionId);
      submission.onSuccess?.();
    },
    onError: (error, submission) => {
      console.error("Failed to delete comment:", error);
      submission.onError?.(error);
    },
  });

  function deleteSubmission(): DeleteSubmission {
    return { commentId, discussionId, parentId, onSuccess, onError };
  }
  function editSubmission(draft: CommentUpdateDraft): EditSubmission {
    return { commentId, discussionId, parentId, draft, onSuccess, onError };
  }
  return {
    loading: editMutation.isPending || deleteMutation.isPending,
    editComment: (draft: CommentUpdateDraft) => editMutation.mutate(editSubmission(draft)),
    editCommentAsync: (draft: CommentUpdateDraft) =>
      editMutation.mutateAsync(editSubmission(draft)),
    deleteComment: () => deleteMutation.mutate(deleteSubmission()),
    deleteCommentAsync: () => deleteMutation.mutateAsync(deleteSubmission()),
    isEditLoading: editMutation.isPending,
    isDeleteLoading: deleteMutation.isPending,
  };
}
