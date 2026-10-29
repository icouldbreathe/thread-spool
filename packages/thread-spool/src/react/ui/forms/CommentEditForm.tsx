import { getErrorMessage } from "../feedback/errorMessages";
import styles from "./forms.module.css";
import { memo, useEffect, useEffectEvent, useRef, useId, useState } from "react";
import { useCommentInput } from "../../client/hooks/useCommentInput";
import { useCommentMutations } from "../../client/hooks/useCommentMutations";
import type { Comment, CommentUpdateDraft, CommentView } from "@/core/types";
import { useCommentActions } from "../../client/context/CommentActionContext";
import { StatusMessage } from "../feedback/StatusMessage";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolContext";

import { usePresentation } from "../context/PresentationContext";
import { joinClasses } from "../utils/classNames";
import { UI_MOTION } from "../utils/motion";

interface Props {
  comment: Comment;
  setIsEditing: (isEditing: boolean) => void;
}

function CommentEdit({ comment, setIsEditing }: Props) {
  const id = useId();
  const { classNames } = usePresentation();
  const { maxCommentLength, inputMimeType } = useThreadSpoolConfig();
  const { onEditSuccess } = useCommentActions();
  const {
    input,
    setInput,
    errorMsg,
    setErrorMsg,
    successMsg,
    setSuccessMsg,
    validateContent,
  } = useCommentInput({
    initialDisplayName: comment.author.displayName,
    initialInput: comment.body.source.value,
  });

  const { discussionId } = useCommentActions();
  const [completion, setCompletion] = useState<{ comment?: CommentView } | null>(null);

  const { loading, editComment } = useCommentMutations({
    commentId: comment.id,
    discussionId,
    parentId: comment.parentId || undefined,
    onSuccess: updatedComment => {
      setSuccessMsg("Updated!");
      setCompletion({ comment: updatedComment });
    },
    onError: error => setErrorMsg(getErrorMessage(error, "Something went wrong while saving your changes. Check the comment before trying again.")),
  });

  const finishEdit = useEffectEvent((completed: { comment?: CommentView }) => {
    setSuccessMsg(null);
    setCompletion(null);
    setIsEditing(false);
    onEditSuccess?.(comment.parentId || undefined, completed.comment);
  });

  useEffect(() => {
    if (completion === null) return;
    const timer = setTimeout(() => {
      finishEdit(completion);
    }, 1000);
    return () => clearTimeout(timer);
  }, [completion]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(
        textareaRef.current.value.length,
        textareaRef.current.value.length
      );
    }, UI_MOTION.collapse);

    return () => clearTimeout(timeout);
  }, []);

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input === comment.body.source.value) return;
    if (!validateContent()) return;

    const draft: CommentUpdateDraft = {
      body: {
        source: {
          value: input,
          mimeType: inputMimeType ?? "text/markdown",
        },
      },
    };
    editComment({ draft });
  };

  return (
    <form className={joinClasses("thread-spool-form", styles.form, classNames.form)} onSubmit={handleEdit} aria-label="Edit form">
      <label id={`${id}-label`} htmlFor={`${id}-text`} className={styles.label}>
        Edit your comment:
      </label>
      <textarea
        ref={textareaRef}
        className={styles.field}
        id={`${id}-text`}
        aria-describedby={`${id}-status`}
        value={input}
        maxLength={maxCommentLength}
        aria-label="Edit comment text"
        aria-labelledby={`${id}-label`}
        onChange={e => {
          setInput(e.target.value);
          setErrorMsg(null);
        }}
        disabled={loading}
      />
      <StatusMessage
        id={`${id}-status`}
        loading={loading}
        successMsg={successMsg}
        errorMsg={errorMsg}
        loadingText="Saving.."
      />
      <div className={styles.actions}>
        <button
          type="submit"
          disabled={
            loading || !input.trim() || input === comment.body.source.value
          }
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => setIsEditing(false)}
          disabled={loading}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default memo(CommentEdit);
