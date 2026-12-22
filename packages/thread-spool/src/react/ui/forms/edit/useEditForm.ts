import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Comment } from "@/core/models/comment";
import type { CommentUpdateDraft } from "@/core/models/commentDraft";
import type { FormLock } from "../layout/formLock";
import { useCommentInput } from "../layout/useCommentInput";
import { useCommentMutations } from "../../../client/hooks/useCommentMutations";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { getErrorMessage } from "../../feedback/errorMessages";
import { useDiscussionInteractions } from "../../discussion/DiscussionInteractionContext";

/**
 * Returns the props of `EditFormView`.
 *
 * @param onClose Called once the changes are saved. The latest one given runs.
 */
export function useEditForm(comment: Comment, onClose: () => void, lock?: FormLock) {
  // The write resolves after this render, so call the latest callback, not the one captured at
  // submit.
  const closeForm = useRef(onClose);
  useEffect(() => {
    closeForm.current = onClose;
  }, [onClose]);

  const { onCommentUpdated } = useDiscussionInteractions();
  const { maxCommentLength, inputMimeType } = useThreadSpoolConfig();

  // A refresh can bring someone else's edit while the form is open. Compared with that, an
  // untouched form would look changed, and saving it would undo their edit.
  const [openedWith] = useState(comment.body.source.value);

  const { input, setInput, errorMsg, setErrorMsg, validateContent } = useCommentInput({
    defaultDisplayName: comment.author.displayName,
    initialInput: openedWith,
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

  const unchanged = input === openedWith;

  const handleEdit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading || lock !== undefined || unchanged) return;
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
