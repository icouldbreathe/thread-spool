import { getErrorMessage } from "../../feedback/errorMessages";
import ErrorMessage from "../../feedback/ErrorMessage";
import styles from "./card.module.css";
import proseStyles from "./prose.module.css";
import { Fragment, memo, useLayoutEffect, useRef, useState, type RefObject } from "react";
import type { Comment } from "@/core/models/comment";
import type { CommentNode } from "@/core/models/commentTree";
import { useCommentAffordances } from "../../../client/hooks/useCommentAffordances";
import EditForm from "../../forms/EditForm";
import ReplyForm from "../../forms/ReplyForm";
import { useDiscussion } from "../../../client/context/DiscussionContext";
import { useViewerCommentPolicy } from "../../../client/hooks/useViewerCommentPolicy";
import { useCommentMutations } from "../../../client/hooks/useCommentMutations";
import { usePresentation } from "../../context/PresentationContext";
import { joinClasses } from "../../utils/classNames";
import { DefaultCommentContent } from "./DefaultCommentContent";
import { CommentHeader } from "./CommentHeader";
import { CommentFooter } from "./CommentFooter";

/** One opened inline form: which form, and which opening of it. */
type InlineFormSelection = { type: "reply" | "edit"; instanceId: number } | null;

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
  const contentRef = useRef<HTMLDivElement>(null);
  /** The trigger whose form is closing, focused again once it is back in the DOM. */
  const restoreFocusTo = useRef<"reply" | "edit" | null>(null);
  const openForm = (type: "reply" | "edit") =>
    setSelectedForm({ type, instanceId: ++nextFormInstanceId.current });
  /** A completion can only close the form instance that started it. */
  const closeInlineForm = (expected: InlineFormSelection) =>
    setSelectedForm((current) => (current === expected ? null : current));
  const closeAndRestoreFocus = (expected: InlineFormSelection) => {
    restoreFocusTo.current = expected?.type ?? null;
    closeInlineForm(expected);
  };
  const action = selectedForm?.type ?? null;
  // The footer renders the closing form's trigger again, so it is the node to hand focus back
  // to. A delete completion keeps the plain close: after a successful delete that button may
  // not exist, and the host decides where focus belongs.
  const closeForm = () => closeInlineForm(selectedForm);

  // Runs after the close commit, when that button is in the document again.
  useLayoutEffect(() => {
    const target = restoreFocusTo.current;
    if (!target || selectedForm) return;
    restoreFocusTo.current = null;
    contentRef.current
      ?.querySelector<HTMLElement>(`[data-thread-action="${target}"]`)
      ?.focus({ preventScroll: true });
  });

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

      <div className={styles.content} ref={contentRef}>
        {action !== "edit" && (
          <Content
            comment={comment}
            className={joinClasses("thread-spool-prose", proseStyles.prose)}
          />
        )}

        {/* One opening of one form at a time: the instance key gives each a fresh subtree. */}
        {selectedForm && (
          <Fragment key={selectedForm.instanceId}>
            {selectedForm.type === "edit" ? (
              <EditForm comment={comment} onClose={() => closeAndRestoreFocus(selectedForm)} />
            ) : (
              <ReplyForm
                parentId={comment.id}
                onCancel={() => closeAndRestoreFocus(selectedForm)}
                onSuccess={() => closeAndRestoreFocus(selectedForm)}
              />
            )}
          </Fragment>
        )}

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
