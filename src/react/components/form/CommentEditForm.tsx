import { memo, useEffect, useRef } from "react";
import { useCommentInput } from "../../hooks/useCommentInput";
import { useEditComment } from "../../hooks/useEditComment";
import type { Comment } from "@/core/types";
import { useCommentActions } from "../../context/CommentActionContext";
import ErrorMessage from "../ErrorMessage";
import { StatusMessage } from "../StatusMessage";
import { useThreadSpoolConfig } from "../../context/ThreadSpoolContext";

interface Props {
  comment: Comment;
  setIsEditing: (isEditing: boolean) => void;
}

function CommentEdit({ comment, setIsEditing }: Props) {
  const { maxCommentLength } = useThreadSpoolConfig();
  const { onEditSuccess, onDeleteSuccess } = useCommentActions();
  const {
    input,
    setInput,
    errorMsg,
    setErrorMsg,
    successMsg,
    setSuccessMsg,
    validateContent,
  } = useCommentInput({
    initialDisplayName: comment.display_name,
    initialInput: comment.content_markdown,
  });

  const { postId } = useCommentActions();

  const { loading, editComment, deleteComment } = useEditComment({
    commentId: comment.id,
    postId,
    parentId: comment.parent_id || undefined,
    onSuccess: updatedComment => {
      // Edit success
      setSuccessMsg("Updated!");
      setTimeout(() => {
        setSuccessMsg(null);
        setIsEditing(false);
        onEditSuccess?.(comment.parent_id || undefined, updatedComment);
      }, 1000);
    },
    onError: setErrorMsg,
  });

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(
        textareaRef.current.value.length,
        textareaRef.current.value.length
      );
    }, 300);

    return () => clearTimeout(timeout);
  }, []);

  const handleEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (input === comment.content_markdown) return;
    if (!validateContent()) return;
    editComment({ input });
  };

  const handleDelete = () => {
    deleteComment(undefined, {
      onSuccess: () => {
        onDeleteSuccess?.(comment.parent_id || undefined, comment.id);
        setIsEditing(false);
      },
    });
  };

  return (
    <form className="my-2" onSubmit={handleEdit}>
      <label id="edit-comment-text" className="text-sm text-foreground/60">
        Edit your comment:
      </label>
      <textarea
        ref={textareaRef}
        className="block min-h-24 w-full resize-y rounded-md border-2 border-dashed border-border bg-background p-2 text-sm focus:outline-none"
        value={input}
        maxLength={maxCommentLength}
        aria-label="Edit comment text"
        aria-labelledby="edit-comment-text"
        onChange={e => {
          setInput(e.target.value);
          setErrorMsg(null);
        }}
        disabled={loading}
      />
      <StatusMessage
        loading={loading}
        successMsg={successMsg}
        errorMsg={errorMsg}
        loadingText="Saving.."
      />
      <div className="mt-2 flex gap-2">
        <button
          type="submit"
          className="rounded-md border border-dashed bg-muted px-3 py-1 text-sm hover:border-accent disabled:opacity-60 disabled:hover:border-border"
          disabled={
            loading || !input.trim() || input === comment.content_markdown
          }
        >
          Save
        </button>
        <button
          type="button"
          className="rounded-md border border-dashed bg-muted px-3 py-1 text-sm text-error hover:border-error"
          onClick={handleDelete}
          disabled={loading}
        >
          Delete
        </button>
        <button
          type="button"
          className="rounded-md border border-dashed bg-muted px-3 py-1 text-sm hover:border-foreground/60"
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
