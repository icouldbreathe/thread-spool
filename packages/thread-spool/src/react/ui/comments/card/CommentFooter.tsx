import { memo } from "react";
import type { Comment } from "@/core/models/comment";
import { formatRelativeTime } from "@/core/time";
import styles from "./card.module.css";

export interface CommentFooterProps {
  comment: Comment;
  /** The author's name element, which describes each action: "Reply, Alice". */
  authorNameId?: string;
  /** One of the comment's inline forms is open, so only the time is shown. */
  formOpen: boolean;
  onReply: () => void;
  onEdit: () => void;
  canReply: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onDelete: () => void;
}

export const CommentFooter = memo(function CommentFooter({
  comment,
  authorNameId,
  formOpen,
  onReply,
  onEdit,
  canReply,
  canEdit,
  canDelete,
  onDelete,
}: CommentFooterProps) {
  const divider = <span className={styles.divider} aria-hidden="true" />;

  return (
    <div className={styles.meta}>
      {comment.timestamps.updatedAt ? (
        <span
          className={styles.when}
          title={`Posted at ${new Date(comment.timestamps.updatedAt).toLocaleString()}`}
        >
          Edited {formatRelativeTime(comment.timestamps.updatedAt)}
        </span>
      ) : (
        <span
          className={styles.when}
          title={`Posted at ${new Date(comment.timestamps.createdAt).toLocaleString()}`}
        >
          {formatRelativeTime(comment.timestamps.createdAt)}
        </span>
      )}

      {!formOpen && (
        <>
          {canReply && (
            <>
              {divider}
              <button
                type="button"
                onClick={onReply}
                data-thread-action="reply"
                aria-describedby={authorNameId}
              >
                Reply
              </button>
            </>
          )}
          {canEdit && (
            <>
              {divider}
              <button
                type="button"
                onClick={onEdit}
                data-thread-action="edit"
                aria-describedby={authorNameId}
              >
                Edit
              </button>
            </>
          )}
          {canDelete && (
            <>
              {divider}
              <button
                type="button"
                className={styles.deleteAction}
                onClick={onDelete}
                data-thread-action="delete"
                aria-describedby={authorNameId}
              >
                Delete
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
});
