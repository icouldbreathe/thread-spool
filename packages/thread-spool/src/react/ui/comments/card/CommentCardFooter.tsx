import { memo } from "react";
import type { Comment } from "@/core/models/comment";
import { formatRelativeTime } from "@/core/time";
import styles from "./card.module.css";

export interface CommentCardFooterProps {
  comment: Comment;
  isReplying: boolean;
  setIsReplying: (replying: boolean) => void;
  isEditing: boolean;
  setIsEditing: (editing: boolean) => void;
  canReply: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onDelete: () => void;
  isDeleting?: boolean;
}

export const CommentCardFooter = memo(function CommentCardFooter({
  comment,
  isReplying,
  setIsReplying,
  isEditing,
  setIsEditing,
  canReply,
  canEdit,
  canDelete,
  onDelete,
  isDeleting = false,
}: CommentCardFooterProps) {
  return (
    <div className={styles.meta}>
      {comment.timestamps.updatedAt ? (
        <span title={`Posted at ${new Date(comment.timestamps.updatedAt).toLocaleString()}`}>
          Edited {formatRelativeTime(comment.timestamps.updatedAt)}
        </span>
      ) : (
        <span title={`Posted at ${new Date(comment.timestamps.createdAt).toLocaleString()}`}>
          {formatRelativeTime(comment.timestamps.createdAt)}
        </span>
      )}

      {canReply && !isReplying && (
        <>
          <span>&middot;</span>
          <button type="button" onClick={() => setIsReplying(true)}>
            Reply
          </button>
        </>
      )}
      {!isEditing && canEdit && (
        <>
          <span>&middot;</span>
          <button type="button" onClick={() => setIsEditing(true)}>
            Edit
          </button>
        </>
      )}
      {canDelete && (
        <>
          <span>&middot;</span>
          <button
            type="button"
            className={styles.deleteAction}
            onClick={onDelete}
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </button>
        </>
      )}
    </div>
  );
});
