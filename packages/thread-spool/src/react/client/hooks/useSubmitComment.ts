import { useDiscussionId } from "../context/DiscussionContext";
import { invalidateDiscussionComments } from "../queries";
import { useMutation } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import type { Comment } from "@/core/models/comment";
import type { CommentCreateDraft } from "@/core/models/commentDraft";
import type { CreatedComment } from "@/core/adapter";

interface SubmitCommentCallbacks {
  /** Called with the comment the create returned, or null when it returned none. */
  onSuccess?: (created: Comment | null) => void;
  onError?: (error: unknown) => void;
}

interface CreateSubmission extends SubmitCommentCallbacks {
  discussionId: string;
  draft: CommentCreateDraft;
}

export function useSubmitComment() {
  const discussionId = useDiscussionId();
  const adapter = useThreadSpoolAdapter();
  const mutation = useMutation<Comment | null, unknown, CreateSubmission>({
    retry: false,
    throwOnError: false,
    // The write is saved once this resolves, so a result without a comment must not
    // fail it: the discussion then shows the comment once its collections refetch.
    mutationFn: async (submission) => {
      const created: CreatedComment | undefined = await adapter.create({
        discussionId: submission.discussionId,
        draft: submission.draft,
      });
      return created?.comment ?? null;
    },
    // The write is persisted here. The submission stays pending until the active
    // collections have refreshed, so the form completes once the new comment is
    // in the discussion rather than leaving a silent gap. A failed refresh does
    // not fail the write: invalidation settles without throwing.
    onSuccess: async (data, submission, _result, { client }) => {
      await invalidateDiscussionComments(client, submission.discussionId);
      // These callbacks update their original React state owners only. Unlike
      // observer notifications, they also survive Activity hiding. After a keyed
      // replacement React ignores the obsolete setters; effects own all timers.
      submission.onSuccess?.(data);
    },
    onError: (error, submission) => {
      console.error("Failed to post comment:", error);
      submission.onError?.(error);
    },
  });

  return {
    loading: mutation.isPending,
    submitComment: (draft: CommentCreateDraft, callbacks?: SubmitCommentCallbacks) =>
      mutation.mutate({ discussionId, draft, ...callbacks }),
    submitCommentAsync: (draft: CommentCreateDraft, callbacks?: SubmitCommentCallbacks) =>
      mutation.mutateAsync({ discussionId, draft, ...callbacks }),
    isSuccess: mutation.isSuccess,
    isError: mutation.isError,
    error: mutation.error,
    data: mutation.data,
  };
}
