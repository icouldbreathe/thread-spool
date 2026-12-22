import { useDiscussionId } from "../context/DiscussionContext";
import { useMutation } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import { invalidateDiscussionComments } from "../queries";
import type { Comment } from "@/core/models/comment";
import type { CommentUpdateDraft } from "@/core/models/commentDraft";
import type { UpdatedComment } from "@/core/adapter";

interface CommentMutationCallbacks {
  onSuccess?: () => void;
  onError?: (error: unknown) => void;
}

interface UseCommentMutationsOptions extends CommentMutationCallbacks {
  commentId: string;
  /** Runs before `onSuccess`, and only if the edit returned a comment. */
  onEdited?: (comment: Comment) => void;
}

interface EditSubmission extends UseCommentMutationsOptions {
  discussionId: string;
  draft: CommentUpdateDraft;
}

type DeleteSubmission = UseCommentMutationsOptions & { discussionId: string };

export function useCommentMutations({
  commentId,
  onSuccess,
  onError,
  onEdited,
}: UseCommentMutationsOptions) {
  const discussionId = useDiscussionId();
  const adapter = useThreadSpoolAdapter();

  const editMutation = useMutation<Comment | null, unknown, EditSubmission>({
    retry: false,

    // The edit is saved once this resolves, so a result without a comment must not fail it.
    mutationFn: async (submission) => {
      const updated: UpdatedComment | undefined = await adapter.update({
        discussionId: submission.discussionId,
        commentId: submission.commentId,
        draft: submission.draft,
      });
      return updated?.comment ?? null;
    },

    // Waits for the refresh, so the form closes once the discussion shows the edit.
    onSuccess: async (saved, submission, _result, { client }) => {
      await invalidateDiscussionComments(client, submission.discussionId);
      if (saved) submission.onEdited?.(saved);
      submission.onSuccess?.();
    },

    onError: (error, submission) => {
      console.error("Failed to edit comment:", error);
      submission.onError?.(error);
    },
  });

  const deleteMutation = useMutation<void, unknown, DeleteSubmission>({
    retry: false,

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
    return { commentId, discussionId, onSuccess, onError };
  }

  function editSubmission(draft: CommentUpdateDraft): EditSubmission {
    return { commentId, discussionId, draft, onSuccess, onError, onEdited };
  }

  return {
    loading: editMutation.isPending || deleteMutation.isPending,
    editComment: (draft: CommentUpdateDraft) => editMutation.mutate(editSubmission(draft)),
    deleteComment: () => deleteMutation.mutate(deleteSubmission()),
    isDeleteLoading: deleteMutation.isPending,
  };
}
