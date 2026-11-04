import { getErrorMessage } from "../../feedback/errorMessages";
import ErrorMessage from "../../feedback/ErrorMessage";
import styles from "./card.module.css";
import proseStyles from "./prose.module.css";
import IconGithubBrand from "@/react/ui/primitives/icons/IconGithubBrand";
import { memo, useState } from "react";
import type { Comment, CommentView } from "@/core/models/comment";
import type { CommentNode } from "@/core/models/commentTree";
import { formatRelativeTime } from "@/core/time";
import { useCommentAffordances } from "../../../client/hooks/useCommentAffordances";
import CommentEdit from "../../forms/CommentEditForm";
import InlineReplyForm from "../../forms/CommentInlineReplyForm";
import SlideExpand from "../../primitives/SlideExpand";
import { useCommentActions } from "../../../client/context/CommentActionContext";
import { useViewerCommentPolicy } from "../../../client/hooks/useViewerCommentPolicy";
import { useCommentMutations } from "../../../client/hooks/useCommentMutations";

import { ParentThreadLine } from "../thread/ThreadLines";
import { COMMENT_LAYOUT } from "../../utils/layout";
import { usePresentation } from "../../context/PresentationContext";
import { joinClasses } from "../../utils/classNames";
import { DefaultAvatar } from "./DefaultAvatar";
import { DefaultCommentContent } from "./DefaultCommentContent";

const IconGithubBrandMemo = memo(IconGithubBrand);

interface Props {
  node: CommentNode;
  onToggleReplies?: () => void;
  canReply?: boolean;
  isHighlighted?: boolean;
  onDeleteClick?: () => void;
}

function CommentCard({ node, onToggleReplies, isHighlighted = false, ...props }: Props) {
  const { classNames } = usePresentation();
  const directReplyCount =
    node.kind === "comment" ? node.view.directReplyCount : node.directReplyCount;

  return (
    <div
      className={joinClasses("thread-spool-comment", styles.card, classNames.comment)}
      data-highlighted={isHighlighted}
    >
      {directReplyCount > 0 && <ParentThreadLine onClick={onToggleReplies} />}
      {node.kind === "comment" ? (
        <CommentCardContent view={node.view} {...props} />
      ) : (
        <div className={styles.content}>
          <p>Deleted comment</p>
        </div>
      )}
    </div>
  );
}

function CommentCardContent({
  view,
  canReply = true,
  onDeleteClick,
}: Pick<Props, "canReply" | "onDeleteClick"> & { view: CommentView }) {
  const comment = view.comment;
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { activeAction, setActiveAction, onDeleteSuccess } = useCommentActions();

  const isEditing = activeAction?.type === "edit" && activeAction.commentId === comment.id;
  const isReplying = activeAction?.type === "reply" && activeAction.commentId === comment.id;

  const setIsEditing = (editing: boolean) => {
    if (editing) {
      setActiveAction({ type: "edit", commentId: comment.id });
    } else {
      setActiveAction(null);
    }
  };

  const setIsReplying = (replying: boolean) => {
    if (replying) {
      setActiveAction({ type: "reply", commentId: comment.id });
    } else {
      setActiveAction(null);
    }
  };

  const { data: policy } = useViewerCommentPolicy();
  const { canEdit, canDelete } = useCommentAffordances(comment, policy);

  const { deleteComment, isDeleteLoading } = useCommentMutations({
    commentId: comment.id,
    parentId: comment.parentId || undefined,
    onError: (error) =>
      setDeleteError(
        getErrorMessage(
          error,
          "Something went wrong while deleting the comment. Check the discussion before trying again.",
        ),
      ),
    onSuccess: () => {
      setDeleteError(null);
      onDeleteSuccess?.(comment.parentId || undefined, comment.id);
      setIsEditing(false);
    },
  });

  const handleDelete = () => {
    setDeleteError(null);
    if (onDeleteClick) {
      onDeleteClick();
    } else {
      deleteComment();
    }
  };

  const { components } = usePresentation();
  const Content = components.CommentContent ?? DefaultCommentContent;

  return (
    <>
      <CommentCardHeader comment={comment} />

      <div className={styles.content}>
        {/* Content View */}
        <SlideExpand isOpen={!isEditing} unmountOnExit>
          <Content
            comment={comment}
            className={joinClasses("thread-spool-prose", proseStyles.prose)}
          />
        </SlideExpand>

        {/* Edit View */}
        <SlideExpand isOpen={isEditing} unmountOnExit>
          <CommentEdit comment={comment} setIsEditing={setIsEditing} />
        </SlideExpand>

        {/* Reply View */}
        <SlideExpand isOpen={isReplying} unmountOnExit>
          <InlineReplyForm
            parentId={comment.id}
            onCancel={() => setIsReplying(false)}
            onSuccess={() => setIsReplying(false)}
          />
        </SlideExpand>

        <ErrorMessage message={deleteError} variant="inline" />
        <CommentCardFooter
          comment={comment}
          isReplying={isReplying}
          setIsReplying={setIsReplying}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          canReply={canReply}
          canEdit={canEdit}
          canDelete={canDelete}
          onDelete={handleDelete}
          isDeleting={isDeleteLoading}
        />
      </div>
    </>
  );
}

export default memo(CommentCard);

const CommentCardHeader = memo(({ comment }: { comment: Comment }) => {
  const { discussionAuthorIdentity } = useCommentActions();
  const authAuthor = comment.author.type === "authenticated" ? comment.author : null;
  const { components } = usePresentation();
  const Avatar = components.Avatar ?? DefaultAvatar;
  const isGithub = authAuthor?.identity.provider === "github";
  const profileUrl =
    authAuthor?.identity.profileUrl ??
    (isGithub && authAuthor ? `https://github.com/${authAuthor.identity.id}` : undefined);
  const handle = authAuthor ? authAuthor.identity.id : "anonymous";

  const isDiscussionAuthor =
    authAuthor != null &&
    Boolean(
      discussionAuthorIdentity &&
        authAuthor.identity.provider === discussionAuthorIdentity.provider &&
        authAuthor.identity.id === discussionAuthorIdentity.id,
    );

  return (
    <div className={styles.header}>
      <Avatar author={comment.author} size={COMMENT_LAYOUT.AVATAR_SIZE} className={styles.avatar} />
      <div className={styles.identity}>
        <div className={styles.authorRow}>
          <span className={styles.author}>{comment.author.displayName}</span>

          <div className={styles.badges}>
            {isGithub && profileUrl && (
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`GitHub: ${authAuthor?.identity.id}`}
                aria-label={`${comment.author.displayName}'s GitHub profile`}
              >
                <IconGithubBrandMemo
                  className={styles.providerIcon}
                  aria-label="GitHub logo"
                  role="img"
                />
              </a>
            )}
            {isGithub && !profileUrl && (
              <span title={`GitHub: ${authAuthor?.identity.id}`}>
                <IconGithubBrandMemo
                  className={styles.providerIcon}
                  aria-label="GitHub logo"
                  role="img"
                />
              </span>
            )}
            {authAuthor &&
              !isGithub &&
              (profileUrl ? (
                <a
                  href={profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.authenticated}
                  title={`Authenticated via ${authAuthor.identity.provider}`}
                  aria-label="Authenticated"
                >
                  <svg
                    className={styles.providerIcon}
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>(Authenticated)</span>
                </a>
              ) : (
                <span
                  className={styles.authenticated}
                  title={`Authenticated via ${authAuthor.identity.provider}`}
                  aria-label="Authenticated"
                >
                  <svg
                    className={styles.providerIcon}
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>(Authenticated)</span>
                </span>
              ))}
            {isDiscussionAuthor && (
              <span className={styles.authorBadge} title="Author">
                Author
              </span>
            )}
          </div>
        </div>

        <div className={styles.handle}>{handle}</div>
      </div>
    </div>
  );
});

const CommentCardFooter = memo(
  ({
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
  }: {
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
  }) => {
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
  },
);
