import { memo } from "react";
import type { Comment } from "@/core/models/comment";
import { formatRelativeTime } from "@/core/time";
import styles from "./card.module.css";

export interface CommentFooterProps {
  comment: Comment;
  action: "reply" | "edit" | null;
  onReply: () => void;
  onEdit: () => void;
  canReply: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onDelete: () => void;
  isDeleting?: boolean;
}

export const CommentFooter = memo(function CommentFooter({
  comment,
  action,
  onReply,
  onEdit,
  canReply,
  canEdit,
  canDelete,
  onDelete,
  isDeleting = false,
}: CommentFooterProps) {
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

      {canReply && action !== "reply" && (
        <>
          <span>&middot;</span>
          <button type="button" onClick={onReply} data-thread-action="reply">
            Reply
          </button>
        </>
      )}
      {action !== "edit" && canEdit && (
        <>
          <span>&middot;</span>
          <button type="button" onClick={onEdit} data-thread-action="edit">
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
