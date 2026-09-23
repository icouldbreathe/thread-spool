import IconGithubBrand from "@/react/ui/components/icons/IconGithubBrand";
import IconIncognito from "@/react/ui/components/icons/IconIncognito";
import { memo } from "react";
import type { Comment } from "@/core/types";
import { formatRelativeTime } from "@/core/time";
import CommentEdit from "./form/CommentEditForm";
import InlineReplyForm from "./form/CommentInlineReplyForm";
import SlideExpand from "./SlideExpand";
import { useStore } from "@nanostores/react";
import { $user } from "@/stores/authStore";
import { useCommentActions } from "../../client/context/CommentActionContext";
import { useThreadSpoolConfig } from "../../client/context/ThreadSpoolContext";

import { ParentThreadLine } from "./ThreadLines";
import { COMMENT_LAYOUT } from "../utils/layout";

const IconGithubBrandMemo = memo(IconGithubBrand);
const IconIncognitoMemo = memo(IconIncognito);

interface Props {
  comment: Comment;
  onToggleReplies?: () => void;
  isHighlighted?: boolean;
}

function CommentCard({
  comment,
  onToggleReplies,
  isHighlighted = false,
}: Props) {
  const { activeAction, setActiveAction } = useCommentActions();
  const { adminUsernames, editWindowMinutes } = useThreadSpoolConfig();
  const user = useStore($user);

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

  const canEdit = (): boolean => {
    const isCommentOwner =
      user && user.user_metadata.user_name === comment.username;
    const isWithinTimeLimit = (() => {
      const createdAt = new Date(comment.createdAt).getTime();
      const now = Date.now();
      const diffMinutes = (now - createdAt) / (1000 * 60);
      return diffMinutes <= editWindowMinutes;
    })();
    const isAdmin =
      (user ?? false) &&
      adminUsernames.includes(
        user?.user_metadata.user_name
      );

    return (isCommentOwner && isWithinTimeLimit) || isAdmin;
  };

  return (
    <div
      className={`relative mt-4 rounded-md transition-colors duration-400 ease-in-out ${isHighlighted ? "bg-accent/5" : ""
        }`}
    >
      <CommentCardHeader comment={comment} />

      <div
        className="relative"
        style={{ marginLeft: COMMENT_LAYOUT.CONTENT_INDENT }}
      >
        {comment.replyCount > 0 && (
          <ParentThreadLine onClick={onToggleReplies} />
        )}

        {/* Content View */}
        <SlideExpand isOpen={!isEditing} unmountOnExit>
          <div
            dangerouslySetInnerHTML={{ __html: comment.html }}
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
  return (
    <div className="flex items-center gap-x-2">
      {comment.avatarUrl ? (
        <CommentCardAvatar url={comment.avatarUrl} />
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
            {comment.displayName}
          </span>

          <div className="inline-flex items-center gap-x-2">
            {comment.authProvider === "github" && (
              <a
                href={`https://github.com/${comment.username}`}
                target="_blank"
                rel="noopener noreferrer"
                title={`GitHub: ${comment.username}`}
                aria-label={`${comment.displayName}'s GitHub profile`}
                className="hover:text-accent"
              >
                <IconGithubBrandMemo
                  className="size-4 sm:size-4"
                  aria-label="GitHub logo"
                  role="img"
                />
              </a>
            )}
            {comment.isPostAuthor && (
              <span
                className="gap-1 rounded-sm bg-accent/10 pr-0.5 pl-1 text-xs font-light text-accent"
                title="Post Author"
              >
                Author
              </span>
            )}
          </div>
        </div>

        <div className="text-xs leading-4 font-light tracking-tight text-foreground/40 before:font-sans before:font-medium before:content-['@'] sm:text-sm">{`${comment.username || "anonymous"}`}</div>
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
  }: {
    comment: Comment;
    isReplying: boolean;
    setIsReplying: (replying: boolean) => void;
    isEditing: boolean;
    setIsEditing: (editing: boolean) => void;
    canEdit: () => boolean;
  }) => {
    return (
      <div className="flex gap-x-1 text-xs tracking-tighter text-foreground/40">
        {comment.updatedAt ? (
          <span
            title={`Posted at ${new Date(comment.updatedAt).toLocaleString()}`}
          >
            Edited {formatRelativeTime(comment.updatedAt)}
          </span>
        ) : (
          <span
            title={`Posted at ${new Date(comment.createdAt).toLocaleString()}`}
          >
            {formatRelativeTime(comment.createdAt)}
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
        {!isEditing && canEdit() && (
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
      </div>
    );
  }
);
