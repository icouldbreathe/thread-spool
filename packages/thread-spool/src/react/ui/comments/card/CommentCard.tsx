import { getErrorMessage } from "../../feedback/errorMessages";
import styles from "./card.module.css";
import proseStyles from "./prose.module.css";
import {
  Fragment,
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { Comment } from "@/core/models/comment";
import type { CommentNode } from "@/core/models/commentTree";
import { useCommentAffordances } from "../../../client/hooks/useCommentAffordances";
import EditForm from "../../forms/edit/EditForm";
import ReplyForm from "../../forms/create/ReplyForm";
import DeleteForm from "../../forms/delete/DeleteForm";
import { useDiscussion } from "../../../client/context/DiscussionContext";
import { useViewer } from "../../../client/hooks/useViewer";
import { useCommentMutations } from "../../../client/hooks/useCommentMutations";
import { useDiscussionInteractions } from "../../discussion/DiscussionInteractionContext";
import { usePresentation } from "../../context/PresentationContext";
import { useThreadSpoolConfig } from "../../../client/context/ThreadSpoolConfigContext";
import { useThreadSpoolSession } from "../../../client/context/SessionContext";
import { joinClasses } from "../../utils/classNames";
import { DefaultCommentContent } from "./DefaultCommentContent";
import { lockFor } from "../../forms/layout/formLock";
import { CommentHeader } from "./CommentHeader";
import { CommentFooter } from "./CommentFooter";
import { CollapsibleBody } from "./CollapsibleBody";

/** One opened inline form: which form, and which opening of it. */
type InlineFormType = "reply" | "edit" | "delete";
type InlineFormSelection = { type: InlineFormType; instanceId: number } | null;

interface Props {
  node: CommentNode;
  /** Absent when this comment has no drawn list. */
  lineAction?: RefObject<(() => void) | null>;
  canReply?: boolean;
  isHighlighted?: boolean;
  /** The highlight animation has ended or been cancelled. */
  onHighlightEnd?: () => void;
}

function CommentCard({ node, lineAction, isHighlighted = false, onHighlightEnd, ...props }: Props) {
  const { classNames } = usePresentation();
  const cardRef = useRef<HTMLDivElement | null>(null);
  /** The text that names the card: the author, or what stands in for a deleted comment. */
  const nameId = useId();

  // A new comment can land out of view: a deep reply, or page one after posting
  // from a later page. Bring it in only then, and only as far as needed.
  useEffect(() => {
    const card = cardRef.current;
    if (!isHighlighted || !card) return;
    const { top, bottom } = card.getBoundingClientRect();
    if (top >= 0 && bottom <= window.innerHeight) return;
    // No behavior: the scroll follows the host's scroll-behavior.
    card.scrollIntoView?.({ block: "nearest" });
  }, [isHighlighted]);

  // The stylesheet owns how long the highlight lasts; the card only reports its
  // end. The animation is drawn on the card's ::after, so its events arrive here.
  // It is absent under reduced motion, where there is no highlight to end.
  useEffect(() => {
    const card = cardRef.current;
    if (!isHighlighted || !card || !onHighlightEnd) return;
    card.addEventListener("animationend", onHighlightEnd);
    card.addEventListener("animationcancel", onHighlightEnd);
    return () => {
      card.removeEventListener("animationend", onHighlightEnd);
      card.removeEventListener("animationcancel", onHighlightEnd);
    };
  }, [isHighlighted, onHighlightEnd]);

  return (
    <div
      ref={cardRef}
      // A role rather than an <article>, so a host's article styles cannot reach it.
      role="article"
      aria-labelledby={nameId}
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
        <CommentCardContent
          comment={node.view.comment}
          nameId={nameId}
          isHighlighted={isHighlighted}
          {...props}
        />
      ) : (
        <div className={styles.header}>
          <span
            className={joinClasses(styles.avatarSlot, "thread-spool-avatar")}
            aria-hidden="true"
          >
            <span className={joinClasses(styles.avatar, styles.avatarPlaceholder)} />
          </span>
          <p id={nameId} className={styles.tombstone}>
            Deleted comment
          </p>
        </div>
      )}
    </div>
  );
}

function CommentCardContent({
  comment,
  nameId,
  isHighlighted,
  canReply = true,
}: Pick<Props, "canReply" | "isHighlighted"> & { comment: Comment; nameId: string }) {
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const { discussionOwnerId, locked } = useDiscussion();
  const {
    showSignedInMark,
    signedInMarkUrl,
    profiles,
    identityProviders,
    showGeneratedTag,
    showAuthorBadge,
    collapseLongComments,
    collapsedCommentLines,
    defaultAuthenticatedAvatarUrl,
    defaultGuestAvatarUrl,
    allowAnonymous,
  } = useThreadSpoolConfig();
  const { user } = useThreadSpoolSession();
  const { data: viewer } = useViewer();
  const { canEdit, canDelete, canReply: viewerMayReply } = useCommentAffordances(comment, viewer);
  // A locked discussion takes no replies, a reader who can neither sign in as themselves nor
  // post as a guest has none to write, and the backend may not allow this viewer to reply.
  const mayReply = canReply && !locked && (user !== null || allowAnonymous) && viewerMayReply;
  /**
   * Each card owns its inline reply/edit/delete selection. A card can therefore hold a draft
   * while another one opens or closes its own; within a card, an open form takes the footer's
   * actions away, so it has to close before another opens.
   */
  const [selectedForm, setSelectedForm] = useState<InlineFormSelection>(null);
  /**
   * Whether the whole body is shown. It lives here, not in the body, so it survives an
   * edit. A comment that has just been posted starts shown: its writer has read it.
   */
  const [bodyExpanded, setBodyExpanded] = useState(Boolean(isHighlighted));
  const nextFormInstanceId = useRef(0);
  const contentRef = useRef<HTMLDivElement>(null);
  /** The trigger whose form is closing, focused again once it is back in the DOM. */
  const restoreFocusTo = useRef<InlineFormType | null>(null);
  const openForm = (type: InlineFormType) => {
    setDeleteError(null);
    setSelectedForm({ type, instanceId: ++nextFormInstanceId.current });
  };
  /** A completion can only close the form instance that started it. */
  const closeInlineForm = (expected: InlineFormSelection) =>
    setSelectedForm((current) => (current === expected ? null : current));
  const closeAndRestoreFocus = (expected: InlineFormSelection) => {
    restoreFocusTo.current = expected?.type ?? null;
    if (expected?.type === "delete") setDeleteError(null);
    closeInlineForm(expected);
  };
  // The footer renders its actions again, so the closing form's trigger is a new node to
  // hand focus back to. A delete completion keeps the plain close: after a successful delete
  // that button may not exist, and the host decides where focus belongs.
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

  const { onCommentDeleted } = useDiscussionInteractions();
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
      onCommentDeleted(comment.id);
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

  return (
    <>
      <CommentHeader
        comment={comment}
        discussionOwnerId={discussionOwnerId}
        nameId={nameId}
        defaultAuthenticatedAvatarUrl={defaultAuthenticatedAvatarUrl}
        defaultGuestAvatarUrl={defaultGuestAvatarUrl}
        showSignedInMark={showSignedInMark}
        signedInMarkUrl={signedInMarkUrl}
        profiles={profiles}
        identityProviders={identityProviders}
        showGeneratedTag={showGeneratedTag}
        showAuthorBadge={showAuthorBadge}
      />

      <div className={styles.content} ref={contentRef}>
        {/* Editing happens in place: the form stands where the text was. */}
        {selectedForm?.type === "edit" ? (
          <EditForm
            key={selectedForm.instanceId}
            comment={comment}
            lock={lockFor(canEdit, user !== null)}
            onClose={() => closeAndRestoreFocus(selectedForm)}
          />
        ) : (
          <CollapsibleBody
            lines={collapsedCommentLines}
            expanded={bodyExpanded || !collapseLongComments}
            onExpand={() => setBodyExpanded(true)}
          >
            <Content
              comment={comment}
              className={joinClasses("thread-spool-prose", proseStyles.prose)}
            />
          </CollapsibleBody>
        )}

        <CommentFooter
          comment={comment}
          authorNameId={nameId}
          formOpen={selectedForm !== null}
          onReply={() => openForm("reply")}
          onEdit={() => openForm("edit")}
          canReply={mayReply}
          canEdit={canEdit}
          canDelete={canDelete}
          onDelete={() => openForm("delete")}
        />

        {/* One opening of one form at a time: the instance key gives each a fresh subtree. */}
        {selectedForm && selectedForm.type !== "edit" && (
          <Fragment key={selectedForm.instanceId}>
            {selectedForm.type === "delete" && (
              <DeleteForm
                lock={lockFor(canDelete, user !== null)}
                loading={isDeleteLoading}
                errorMsg={deleteError}
                onConfirm={handleDelete}
                onCancel={() => closeAndRestoreFocus(selectedForm)}
              />
            )}
            {selectedForm.type === "reply" && (
              <ReplyForm
                parentId={comment.id}
                onCancel={() => closeAndRestoreFocus(selectedForm)}
                onSuccess={() => closeAndRestoreFocus(selectedForm)}
              />
            )}
          </Fragment>
        )}
      </div>
    </>
  );
}

export default memo(CommentCard);
