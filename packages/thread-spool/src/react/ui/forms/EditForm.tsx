import { getErrorMessage } from "../feedback/errorMessages";
import styles from "./forms.module.css";
import { BodyField } from "./BodyField";
import { memo, useEffect, useEffectEvent, useRef, useId } from "react";
import { useCommentInput } from "./useCommentInput";
import { useCommentMutations } from "../../client/hooks/useCommentMutations";
import type { Comment } from "@/core/models/comment";
import type { CommentUpdateDraft } from "@/core/models/commentDraft";
import { StatusMessage } from "../feedback/StatusMessage";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolConfigContext";

import { usePresentation } from "../context/PresentationContext";
import { joinClasses } from "../utils/classNames";

interface Props {
  comment: Comment;
  onClose: () => void;
}

function EditForm({ comment, onClose }: Props) {
  const id = useId();
  const { classNames } = usePresentation();
  const { maxCommentLength, inputMimeType } = useThreadSpoolConfig();
  const { input, setInput, errorMsg, setErrorMsg, successMsg, setSuccessMsg, validateContent } =
    useCommentInput({
      initialDisplayName: comment.author.displayName,
      initialInput: comment.body.source.value,
    });

  const { loading, editComment } = useCommentMutations({
    commentId: comment.id,
    parentId: comment.parentId || undefined,
    onSuccess: () => {
      setSuccessMsg("Updated!");
    },
    onError: (error) =>
      setErrorMsg(
        getErrorMessage(
          error,
          "Something went wrong while saving your changes. Check the comment before trying again.",
        ),
      ),
  });

  const finishEdit = useEffectEvent(() => {
    setSuccessMsg(null);
    onClose();
  });

  useEffect(() => {
    if (successMsg === null) return;
    const timer = setTimeout(() => {
      finishEdit();
    }, 1000);
    return () => clearTimeout(timer);
  }, [successMsg]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    textareaRef.current?.focus();
    textareaRef.current?.setSelectionRange(
      textareaRef.current.value.length,
      textareaRef.current.value.length,
    );
  }, []);

  const busy = loading || successMsg !== null;

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || input === comment.body.source.value) return;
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
    <form
      className={joinClasses("thread-spool-form", styles.form, classNames.form)}
      onSubmit={handleEdit}
      onKeyDown={(event) => {
        // Escape leaves the composer, and a submit in flight keeps it open.
        if (event.key !== "Escape" || busy) return;
        event.stopPropagation();
        onClose();
      }}
      aria-label="Edit form"
      data-dismissible=""
    >
      <BodyField
        id={`${id}-text`}
        label="Edit your comment:"
        labelVisible
        ref={textareaRef}
        describedBy={`${id}-status`}
        value={input}
        maxLength={maxCommentLength}
        onValueChange={(value) => {
          setInput(value);
          setErrorMsg(null);
        }}
        disabled={busy}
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
          disabled={busy || !input.trim() || input === comment.body.source.value}
        >
          Save
        </button>
        <button
          type="button"
          className={styles.cancel}
          onClick={() => {
            setSuccessMsg(null);
            onClose();
          }}
          disabled={loading}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default memo(EditForm);
