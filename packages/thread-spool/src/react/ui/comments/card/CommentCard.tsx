import { getErrorMessage } from "../../feedback/errorMessages";
import ErrorMessage from "../../feedback/ErrorMessage";
import styles from "./card.module.css";
import proseStyles from "./prose.module.css";
import { memo, useState } from "react";
import type { Comment } from "@/core/models/comment";
import type { CommentNode } from "@/core/models/commentTree";
import { useCommentAffordances } from "../../../client/hooks/useCommentAffordances";
import CommentEditForm from "../../forms/CommentEditForm";
import CommentInlineReplyForm from "../../forms/CommentInlineReplyForm";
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
        <CommentCardContent comment={node.view.comment} {...props} />
      ) : (
        <div className={styles.content}>
          <p>Deleted comment</p>
        </div>
      )}
    </div>
  );
}

function CommentCardContent({
  comment,
  canReply = true,
}: Pick<Props, "canReply"> & { comment: Comment }) {
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { activeAction, setActiveAction, discussionAuthorIdentity } = useCommentActions();

  const action = activeAction?.commentId === comment.id ? activeAction.type : null;
  const closeAction = () => setActiveAction(null);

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
      closeAction();
    },
  });

  const handleDelete = () => {
    setDeleteError(null);
    deleteComment();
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
        <SlideExpand isOpen={action !== "edit"} unmountOnExit>
          <Content
            comment={comment}
            className={joinClasses("thread-spool-prose", proseStyles.prose)}
          />
        </SlideExpand>

        {/* Edit View */}
        <SlideExpand isOpen={action === "edit"} unmountOnExit>
          <CommentEditForm comment={comment} onClose={closeAction} />
        </SlideExpand>

        {/* Reply View */}
        <SlideExpand isOpen={action === "reply"} unmountOnExit>
          <CommentInlineReplyForm
            parentId={comment.id}
            onCancel={closeAction}
            onSuccess={closeAction}
          />
        </SlideExpand>

        <ErrorMessage message={deleteError} variant="inline" />
        <CommentCardFooter
          comment={comment}
          action={action}
          onReply={() => setActiveAction({ type: "reply", commentId: comment.id })}
          onEdit={() => setActiveAction({ type: "edit", commentId: comment.id })}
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
