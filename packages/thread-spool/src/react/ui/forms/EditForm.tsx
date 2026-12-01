import { getErrorMessage } from "../feedback/errorMessages";
import { CommentFormLayout } from "./CommentFormLayout";
import { memo, useEffect, useRef } from "react";
import { useCommentInput } from "./useCommentInput";
import { useCommentMutations } from "../../client/hooks/useCommentMutations";
import type { Comment } from "@/core/models/comment";
import type { CommentUpdateDraft } from "@/core/models/commentDraft";
import LoadingIndicator from "../primitives/LoadingIndicator";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";

import { usePresentation } from "../context/PresentationContext";

interface Props {
  comment: Comment;
  onClose: () => void;
}

function EditForm({ comment, onClose }: Props) {
  // The write resolves after this render, so close through the callback the parent
  // most recently rendered rather than the one captured at submit time.
  const closeForm = useRef(onClose);
  useEffect(() => {
    closeForm.current = onClose;
  }, [onClose]);

  const { classNames } = usePresentation();
  const { maxCommentLength, inputMimeType, formHelp } = useThreadSpoolConfig();
  const { input, setInput, errorMsg, setErrorMsg, validateContent } = useCommentInput({
    initialDisplayName: comment.author.displayName,
    initialInput: comment.body.source.value,
  });

  const { loading, editComment } = useCommentMutations({
    commentId: comment.id,
    parentId: comment.parentId || undefined,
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

  const handleEdit = (e: React.FormEvent) => {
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

  return (
    <CommentFormLayout
      label="Edit form"
      className={classNames.form}
      bodyLabel="Edit your comment"
      bodyLabelVisible
      formHelp={formHelp}
      body={input}
      onBodyChange={(value) => {
        setInput(value);
        setErrorMsg(null);
      }}
      maxCommentLength={maxCommentLength}
      loading={loading}
      errorMsg={errorMsg}
      onSubmit={handleEdit}
      onCancel={onClose}
      pristine={unchanged}
      autoFocus
      actions={
        <button
          type="submit"
          disabled={loading || !input.trim() || input.length > maxCommentLength || unchanged}
          data-busy={loading || undefined}
        >
          {loading && (
            <span aria-hidden="true">
              <LoadingIndicator />
            </span>
          )}
          {loading ? "Saving" : "Save"}
        </button>
      }
    />
  );
}

export default memo(EditForm);
