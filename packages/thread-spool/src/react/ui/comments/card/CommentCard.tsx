import { getErrorMessage } from "../../feedback/errorMessages";
import ErrorMessage from "../../feedback/ErrorMessage";
import styles from "./card.module.css";
import proseStyles from "./prose.module.css";
import { memo, useState } from "react";
import type { CommentView } from "@/core/models/comment";
import type { CommentNode } from "@/core/models/commentTree";
import { useCommentAffordances } from "../../../client/hooks/useCommentAffordances";
import CommentEdit from "../../forms/CommentEditForm";
import InlineReplyForm from "../../forms/CommentInlineReplyForm";
import SlideExpand from "../../primitives/SlideExpand";
import { useCommentActions } from "../../../client/context/CommentActionContext";
import { useViewerCommentPolicy } from "../../../client/hooks/useViewerCommentPolicy";
import { useCommentMutations } from "../../../client/hooks/useCommentMutations";

import { ParentThreadLine } from "../thread/ThreadLines";
import { usePresentation } from "../../context/PresentationContext";
import { joinClasses } from "../../utils/classNames";
import { DefaultCommentContent } from "./DefaultCommentContent";
import { CommentCardHeader } from "./CommentCardHeader";
import { CommentCardFooter } from "./CommentCardFooter";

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
  const { activeAction, setActiveAction, onDeleteSuccess, discussionAuthorIdentity } =
    useCommentActions();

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
  const Avatar = components.Avatar;

  return (
    <>
      <CommentCardHeader
        comment={comment}
        discussionAuthorIdentity={discussionAuthorIdentity}
        Avatar={Avatar}
      />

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
