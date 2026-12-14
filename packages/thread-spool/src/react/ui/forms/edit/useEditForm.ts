import { useEffect, useRef, type FormEvent } from "react";
import type { Comment } from "@/core/models/comment";
import type { CommentUpdateDraft } from "@/core/models/commentDraft";
import { useCommentInput } from "../layout/useCommentInput";
import { useCommentMutations } from "../../../client/hooks/useCommentMutations";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { getErrorMessage } from "../../feedback/errorMessages";
import { useDiscussionInteractions } from "../../discussion/DiscussionInteractionContext";

/**
 * The edit-comment logic: the input, starting from the comment's own text, the
 * save, and the feedback. It returns the props of the props-only edit form view.
 *
 * @param comment The comment being edited. Its text is the starting input.
 * @param onClose Called once the changes are saved. The latest one given runs.
 */
export function useEditForm(comment: Comment, onClose: () => void) {
  // The write resolves after this render, so close through the callback the parent
  // most recently rendered rather than the one captured at submit time.
  const closeForm = useRef(onClose);
  useEffect(() => {
    closeForm.current = onClose;
  }, [onClose]);

  const { onCommentUpdated } = useDiscussionInteractions();
  const { maxCommentLength, inputMimeType } = useThreadSpoolConfig();
  const { input, setInput, errorMsg, setErrorMsg, validateContent } = useCommentInput({
    defaultDisplayName: comment.author.displayName,
    initialInput: comment.body.source.value,
  });

  const { loading, editComment } = useCommentMutations({
    commentId: comment.id,
    parentId: comment.parentId || undefined,
    onEdited: onCommentUpdated,
    onSuccess: () => {
      closeForm.current();
    },
    onError: (error) =>
      setErrorMsg(
        getErrorMessage(
          error,
          "Something went wrong while saving your changes. Check the comment before trying again.",
        ),
      ),
  });

  const unchanged = input === comment.body.source.value;

  const handleEdit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (loading || unchanged) return;
    if (!validateContent()) return;

    const draft: CommentUpdateDraft = {
      body: {
        source: {
          value: input,
          mimeType: inputMimeType ?? "text/markdown",
        },
      },
    };
    editComment(draft);
  };

  return {
    input,
    loading,
    errorMsg,
    unchanged,
    maxCommentLength,
    onInputChange: (value: string) => {
      setInput(value);
      setErrorMsg(null);
    },
    onSubmit: handleEdit,
  };
}
