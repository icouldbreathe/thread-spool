import { memo } from "react";
import type { Comment } from "@/core/models/comment";
import { formatFullTime, formatRelativeTime } from "@/core/utils/time";
import styles from "./card.module.css";
import { joinClasses } from "../../utils/classNames";

export interface CommentFooterProps {
  /** The comment whose time is shown, as edited when it has an update time. */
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
  const { createdAt, updatedAt } = comment.timestamps;
  const shownAt = updatedAt ?? createdAt;
  const posted = formatFullTime(createdAt);
  const divider = <span className={styles.divider} aria-hidden="true" />;

  return (
    <div className={styles.meta}>
      <span
        className={styles.when}
        title={
          updatedAt
            ? `Edited at ${formatFullTime(updatedAt)}\nPosted at ${posted}`
            : `Posted at ${posted}`
        }
      >
        {updatedAt && "Edited "}
        <time dateTime={new Date(shownAt).toISOString()}>{formatRelativeTime(shownAt)}</time>
      </span>

      {!formOpen && (canReply || canEdit || canDelete) && (
        <>
          {divider}
          {/* One group, so a narrow footer moves the actions under the time together. */}
          <div className={styles.actions}>
            {canReply && (
              <button
                type="button"
                className={styles.action}
                onClick={onReply}
                data-thread-action="reply"
                aria-describedby={authorNameId}
              >
                Reply
              </button>
            )}
            {canEdit && (
              <>
                {canReply && divider}
                <button
                  type="button"
                  className={styles.action}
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
                {(canReply || canEdit) && divider}
                <button
                  type="button"
                  className={joinClasses(styles.action, styles.deleteAction)}
                  onClick={onDelete}
                  data-thread-action="delete"
                  aria-describedby={authorNameId}
                >
                  Delete
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
});
