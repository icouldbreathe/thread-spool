import IconGithubBrand from "@/react/ui/components/icons/IconGithubBrand";
import IconIncognito from "@/react/ui/components/icons/IconIncognito";
import { memo } from "react";
import type { Comment, CommentView } from "@/core/types";
import { formatRelativeTime } from "@/core/time";
import { useCommentAffordances } from "../../client/hooks/useCommentAffordances";
import CommentEdit from "./form/CommentEditForm";
import InlineReplyForm from "./form/CommentInlineReplyForm";
import SlideExpand from "./SlideExpand";
import { useCommentActions } from "../../client/context/CommentActionContext";
import { useViewerCommentPolicy } from "../../client/hooks/useViewerCommentPolicy";
import { useEditComment } from "../../client/hooks/useEditComment";

import { ParentThreadLine } from "./ThreadLines";
import { COMMENT_LAYOUT } from "../utils/layout";

const IconGithubBrandMemo = memo(IconGithubBrand);
const IconIncognitoMemo = memo(IconIncognito);

interface Props {
  view: CommentView;
  onToggleReplies?: () => void;
  isHighlighted?: boolean;
  onDeleteClick?: () => void;
}

function CommentCard({
  view,
  onToggleReplies,
  isHighlighted = false,
  onDeleteClick,
}: Props) {
  const comment = view.comment;
  const {
    activeAction,
    setActiveAction,
    discussionId,
    onDeleteSuccess,
  } = useCommentActions();

  const isEditing =
    activeAction?.type === "edit" && activeAction.commentId === comment.id;
  const isReplying =
    activeAction?.type === "reply" && activeAction.commentId === comment.id;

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

  const { deleteComment, isDeleteLoading } = useEditComment({
    commentId: comment.id,
    discussionId,
    parentId: comment.parentId || undefined,
    onSuccess: () => {
      onDeleteSuccess?.(comment.parentId || undefined, comment.id);
      setIsEditing(false);
    },
  });

  const handleDelete = () => {
    if (onDeleteClick) {
      onDeleteClick();
    } else {
      deleteComment();
    }
  };

  const bodyContent =
    comment.body.rendered?.value ?? comment.body.source.value;

  return (
    <div
      className={`relative mt-4 rounded-md transition-colors duration-400 ease-in-out ${
        isHighlighted ? "bg-accent/5" : ""
      }`}
    >
      <CommentCardHeader comment={comment} />

      <div
        className="relative"
        style={{ marginLeft: COMMENT_LAYOUT.CONTENT_INDENT }}
      >
        {view.directReplyCount > 0 && (
          <ParentThreadLine onClick={onToggleReplies} />
        )}

        {/* Content View */}
        <SlideExpand isOpen={!isEditing} unmountOnExit>
          <div
            dangerouslySetInnerHTML={{ __html: bodyContent }}
            className="app-prose-comments py-2"
          ></div>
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

        <CommentCardFooter
          comment={comment}
          isReplying={isReplying}
          setIsReplying={setIsReplying}
          isEditing={isEditing}
          setIsEditing={setIsEditing}
          canEdit={canEdit}
          canDelete={canDelete}
          onDelete={handleDelete}
          isDeleting={isDeleteLoading}
        />
      </div>
    </div>
  );
}

export default memo(CommentCard);

const CommentCardAvatar = memo(({ url }: { url: string }) => {
  return (
    <img
      src={url}
      loading="lazy"
      decoding="async"
      alt="avatar"
      width={COMMENT_LAYOUT.AVATAR_SIZE}
      height={COMMENT_LAYOUT.AVATAR_SIZE}
      className="inline-block overflow-hidden rounded-full bg-border fill-foreground text-transparent"
    />
  );
});

const CommentCardHeader = memo(({ comment }: { comment: Comment }) => {
  const { discussionAuthorIdentity } = useCommentActions();
  const authAuthor =
    comment.author.type === "authenticated" ? comment.author : null;
  const avatarUrl = authAuthor?.avatarUrl;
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
      authAuthor.identity.id === discussionAuthorIdentity.id
    );

  return (
    <div className="flex items-center gap-x-2">
      {avatarUrl ? (
        <CommentCardAvatar url={avatarUrl} />
      ) : (
        <IconIncognitoMemo
          className="size-8 rounded-full bg-border fill-foreground p-1 text-foreground opacity-60"
          aria-label="Anonymous avatar"
          role="img"
        />
      )}

      <div
        style={{ maxHeight: `${COMMENT_LAYOUT.AVATAR_SIZE}px` }}
        className="flex max-h-7 flex-col justify-start text-base font-semibold tracking-tight sm:text-lg"
      >
        <div className="flex flex-row items-center gap-x-2 leading-4">
          <span className="text-foreground/90 capitalize">
            {comment.author.displayName}
          </span>

          <div className="inline-flex items-center gap-x-2">
            {isGithub && profileUrl && (
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={`GitHub: ${authAuthor?.identity.id}`}
                aria-label={`${comment.author.displayName}'s GitHub profile`}
                className="hover:text-accent"
              >
                <IconGithubBrandMemo
                  className="size-4 sm:size-4"
                  aria-label="GitHub logo"
                  role="img"
                />
              </a>
            )}
            {isGithub && !profileUrl && (
              <span title={`GitHub: ${authAuthor?.identity.id}`}>
                <IconGithubBrandMemo
                  className="size-4 sm:size-4 text-foreground/60"
                  aria-label="GitHub logo"
                  role="img"
                />
              </span>
            )}
            {authAuthor && !isGithub && (
              profileUrl ? (
                <a
                  href={profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 text-xs text-foreground/50 hover:text-accent"
                  title={`Authenticated via ${authAuthor.identity.provider}`}
                  aria-label="Authenticated"
                >
                  <svg
                    className="size-3.5 text-accent"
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
                  className="inline-flex items-center gap-0.5 text-xs text-foreground/50"
                  title={`Authenticated via ${authAuthor.identity.provider}`}
                  aria-label="Authenticated"
                >
                  <svg
                    className="size-3.5 text-accent"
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
              )
            )}
            {isDiscussionAuthor && (
              <span
                className="gap-1 rounded-sm bg-accent/10 px-1 py-0.5 text-xs font-light text-accent"
                title="Author"
              >
                Author
              </span>
            )}
          </div>
        </div>

        <div className="text-xs leading-4 font-light tracking-tight text-foreground/40 before:font-sans before:font-medium before:content-['@'] sm:text-sm">{handle}</div>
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
    canEdit: boolean;
    canDelete: boolean;
    onDelete: () => void;
    isDeleting?: boolean;
  }) => {
    return (
      <div className="flex gap-x-1 text-xs tracking-tighter text-foreground/40">
        {comment.timestamps.updatedAt ? (
          <span
            title={`Posted at ${new Date(comment.timestamps.updatedAt).toLocaleString()}`}
          >
            Edited {formatRelativeTime(comment.timestamps.updatedAt)}
          </span>
        ) : (
          <span
            title={`Posted at ${new Date(comment.timestamps.createdAt).toLocaleString()}`}
          >
            {formatRelativeTime(comment.timestamps.createdAt)}
          </span>
        )}

        {!comment.parentId && !isReplying && (
          <>
            <span className="text-foreground/40">&middot;</span>
            <button
              type="button"
              className="font-bold text-foreground/40 hover:text-accent"
              onClick={() => setIsReplying(true)}
            >
              Reply
            </button>
          </>
        )}
        {!isEditing && canEdit && (
          <>
            <span className="text-foreground/40">&middot;</span>
            <button
              type="button"
              className="font-bold text-foreground/40 hover:text-accent"
              onClick={() => setIsEditing(true)}
            >
              Edit
            </button>
          </>
        )}
        {canDelete && (
          <>
            <span className="text-foreground/40">&middot;</span>
            <button
              type="button"
              className="font-bold text-foreground/40 hover:text-error disabled:opacity-60"
              onClick={onDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting..." : "Delete"}
            </button>
          </>
        )}
      </div>
    );
  }
);
