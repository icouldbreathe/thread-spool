import { useDiscussionId } from "../context/DiscussionContext";
import { invalidateDiscussionComments } from "../queries";
import { useMutation } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import type { CommentCreateDraft } from "@/core/models/commentDraft";
import { readSavedComment, type SavedComment } from "@/core/savedComment";

interface SubmitCommentCallbacks {
  onSuccess?: (created: SavedComment) => void;
  onError?: (error: unknown) => void;
}

interface CreateSubmission extends SubmitCommentCallbacks {
  discussionId: string;
  draft: CommentCreateDraft;
}

export function useSubmitComment() {
  const discussionId = useDiscussionId();
  const adapter = useThreadSpoolAdapter();
  const mutation = useMutation<SavedComment, unknown, CreateSubmission>({
    retry: false,
    throwOnError: false,
    mutationFn: async (submission) =>
      readSavedComment(
        "create",
        await adapter.create({ discussionId: submission.discussionId, draft: submission.draft }),
      ),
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
