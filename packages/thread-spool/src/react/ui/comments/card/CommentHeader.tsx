import { memo, type ComponentType } from "react";
import type { Comment } from "@/core/models/comment";
import type { DiscussionOwner } from "@/core/policy";
import IconGithubBrand from "@/react/ui/primitives/icons/IconGithubBrand";
import type { AvatarProps } from "../../types";
import { joinClasses } from "../../utils/classNames";
import { DefaultAvatar } from "./DefaultAvatar";
import styles from "./card.module.css";

const IconGithubBrandMemo = memo(IconGithubBrand);

/** Layout hint for replacement avatars; the slot owns the box. */
const AVATAR_SIZE = 32;

export interface CommentHeaderProps {
  comment: Comment;
  discussionOwner?: DiscussionOwner;
  /** Put on the author's name, for the card and its actions to refer to. */
  nameId?: string;
  Avatar?: ComponentType<AvatarProps>;
}

export const CommentHeader = memo(function CommentHeader({
  comment,
  discussionOwner,
  nameId,
  Avatar = DefaultAvatar,
}: CommentHeaderProps) {
  const authAuthor = comment.author.type === "authenticated" ? comment.author : null;
  const isGithub = authAuthor?.identity.provider === "github";
  const profileUrl =
    authAuthor?.identity.profileUrl ??
    (isGithub && authAuthor ? `https://github.com/${authAuthor.identity.id}` : undefined);
  const handle = authAuthor ? authAuthor.identity.id : "anonymous";

  const isDiscussionAuthor =
    authAuthor != null &&
    Boolean(
      discussionOwner &&
        authAuthor.identity.provider === discussionOwner.provider &&
        authAuthor.identity.id === discussionOwner.id,
    );

  return (
    <div className={styles.header}>
      <span className={joinClasses(styles.avatarSlot, "thread-spool-avatar")}>
        <Avatar author={comment.author} size={AVATAR_SIZE} className={styles.avatar} />
      </span>
      <div className={styles.identity}>
        <div className={styles.authorRow}>
          <span id={nameId} className={styles.author}>
            {comment.author.displayName}
          </span>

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
                  <AuthenticatedIcon />
                  <span>(Authenticated)</span>
                </a>
              ) : (
                <span
                  className={styles.authenticated}
                  title={`Authenticated via ${authAuthor.identity.provider}`}
                  aria-label="Authenticated"
                >
                  <AuthenticatedIcon />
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

function AuthenticatedIcon() {
  return (
    <svg className={styles.providerIcon} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}
