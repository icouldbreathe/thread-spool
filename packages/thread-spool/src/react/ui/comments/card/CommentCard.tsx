import { getErrorMessage } from "../../feedback/errorMessages";
import ErrorMessage from "../../feedback/ErrorMessage";
import styles from "./card.module.css";
import proseStyles from "./prose.module.css";
import { memo, useRef, useState, type RefObject } from "react";
import type { Comment } from "@/core/models/comment";
import type { CommentNode } from "@/core/models/commentTree";
import { useCommentAffordances } from "../../../client/hooks/useCommentAffordances";
import EditForm from "../../forms/EditForm";
import ReplyForm from "../../forms/ReplyForm";
import Collapsible from "../../primitives/Collapsible";
import { useDiscussion } from "../../../client/context/DiscussionContext";
import { useViewerCommentPolicy } from "../../../client/hooks/useViewerCommentPolicy";
import { useCommentMutations } from "../../../client/hooks/useCommentMutations";
import { usePresentation } from "../../context/PresentationContext";
import { joinClasses } from "../../utils/classNames";
import { DefaultCommentContent } from "./DefaultCommentContent";
import { CommentHeader } from "./CommentHeader";
import { CommentFooter } from "./CommentFooter";
import { InlineFormSlot, type InlineFormSelection } from "./InlineFormSlot";

interface Props {
  node: CommentNode;
  /** Absent when this comment has no drawn list. */
  lineAction?: RefObject<(() => void) | null>;
  canReply?: boolean;
  isHighlighted?: boolean;
}

function CommentCard({ node, lineAction, isHighlighted = false, ...props }: Props) {
  const { classNames } = usePresentation();

  return (
    <div
      className={joinClasses("thread-spool-comment", styles.card, classNames.comment)}
      data-highlighted={isHighlighted}
    >
      {lineAction && (
        <span
          className={styles.lineHit}
          data-thread-line-hit=""
          aria-hidden="true"
          onClick={() => lineAction.current?.()}
        />
      )}
      {node.kind === "comment" ? (
        <CommentCardContent comment={node.view.comment} {...props} />
      ) : (
        <div className={styles.header}>
          <span
            className={joinClasses(styles.avatarSlot, "thread-spool-avatar")}
            aria-hidden="true"
          />
          <p className={styles.tombstone}>Deleted comment</p>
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
  const { discussionOwner } = useDiscussion();
  /**
   * Each card owns its inline reply/edit selection. A card can therefore hold a draft while
   * another one opens or closes its own; within a card, opening reply or edit replaces the
   * other.
   */
  const [selectedForm, setSelectedForm] = useState<InlineFormSelection>(null);
  const nextFormInstanceId = useRef(0);
  const openForm = (type: "reply" | "edit") =>
    setSelectedForm({ type, instanceId: ++nextFormInstanceId.current });
  /** A completion can only close the form instance that started it. */
  const closeInlineForm = (expected: InlineFormSelection) =>
    setSelectedForm((current) => (current === expected ? null : current));
  const action = selectedForm?.type ?? null;
  const closeForm = () => closeInlineForm(selectedForm);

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
      closeForm();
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
      <CommentHeader comment={comment} discussionOwner={discussionOwner} Avatar={Avatar} />

      <div className={styles.content}>
        {/* Content View */}
        <Collapsible isOpen={action !== "edit"} unmountOnExit>
          <Content
            comment={comment}
            className={joinClasses("thread-spool-prose", proseStyles.prose)}
          />
        </Collapsible>

        {/* Edit View */}
        <InlineFormSlot selection={selectedForm?.type === "edit" ? selectedForm : null}>
          {(formInstance) => (
            <EditForm comment={comment} onClose={() => closeInlineForm(formInstance)} />
          )}
        </InlineFormSlot>

        {/* Reply View */}
        <InlineFormSlot selection={selectedForm?.type === "reply" ? selectedForm : null}>
          {(formInstance) => (
            <ReplyForm
              parentId={comment.id}
              onCancel={() => closeInlineForm(formInstance)}
              onSuccess={() => closeInlineForm(formInstance)}
            />
          )}
        </InlineFormSlot>

        <ErrorMessage message={deleteError} variant="inline" />
        <CommentFooter
          comment={comment}
          action={action}
          onReply={() => openForm("reply")}
          onEdit={() => openForm("edit")}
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
