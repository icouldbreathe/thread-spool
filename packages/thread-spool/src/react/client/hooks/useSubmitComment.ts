import { useDiscussionId } from "../context/CommentActionContext";
import { invalidateDiscussionComments } from "../queries";
import { useMutation } from "@tanstack/react-query";
import { useThreadSpoolAdapter } from "../context/ThreadSpoolAdapterContext";
import type { CommentCreateDraft } from "@/core/models/commentDraft";
import type { CommentView } from "@/core/models/comment";

interface SubmitCommentCallbacks {
  onSuccess?: (comment: CommentView) => void;
  onError?: (error: unknown) => void;
}

interface CreateSubmission extends SubmitCommentCallbacks {
  discussionId: string;
  draft: CommentCreateDraft;
}

export function useSubmitComment() {
  const discussionId = useDiscussionId();
  const adapter = useThreadSpoolAdapter();
  const mutation = useMutation<CommentView, unknown, CreateSubmission>({
    retry: false,
    throwOnError: false,
    mutationFn: (submission) =>
      adapter.create({ discussionId: submission.discussionId, draft: submission.draft }),
    onSuccess: (data, submission, _result, { client }) => {
      void invalidateDiscussionComments(client, submission.discussionId);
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
