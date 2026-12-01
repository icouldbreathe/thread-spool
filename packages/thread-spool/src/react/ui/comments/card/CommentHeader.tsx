import { memo } from "react";
import type { Comment } from "@/core/models/comment";
import type { DiscussionOwner } from "@/core/policy";
import IconGithubBrand from "@/react/ui/primitives/icons/IconGithubBrand";
import { joinClasses } from "../../utils/classNames";
import { PersonAvatar } from "../../primitives/PersonAvatar";
import styles from "./card.module.css";

const IconGithubBrandMemo = memo(IconGithubBrand);

/** The picture's intrinsic size; the slot owns the box. */
const AVATAR_SIZE = 32;

export interface CommentHeaderProps {
  comment: Comment;
  discussionOwner?: DiscussionOwner;
  /** Put on the author's name, for the card and its actions to refer to. */
  nameId?: string;
  defaultAuthenticatedAvatarUrl?: string | null;
  defaultGuestAvatarUrl?: string | null;
  showProviderBadge?: boolean;
  showHandle?: boolean;
  showAuthorBadge?: boolean;
}

export const CommentHeader = memo(function CommentHeader({
  comment,
  discussionOwner,
  nameId,
  defaultAuthenticatedAvatarUrl,
  defaultGuestAvatarUrl,
  showProviderBadge = true,
  showHandle = true,
  showAuthorBadge = true,
}: CommentHeaderProps) {
  const authAuthor = comment.author.type === "authenticated" ? comment.author : null;
  const isGithub = authAuthor?.identity.provider === "github";
  const profileUrl =
    authAuthor?.identity.profileUrl ??
    (isGithub && authAuthor ? `https://github.com/${authAuthor.identity.id}` : undefined);

  const isDiscussionAuthor =
    authAuthor != null &&
    Boolean(
      discussionOwner &&
        authAuthor.identity.provider === discussionOwner.provider &&
        authAuthor.identity.id === discussionOwner.id,
    );

  const handleAuthor = showHandle ? authAuthor : null;
  const markAuthor = showAuthorBadge && isDiscussionAuthor;

  // Names how the account signed in. It leads the handle.
  const providerMark =
    showProviderBadge &&
    authAuthor &&
    (isGithub ? (
      <span className={styles.providerMark} title={`GitHub: ${authAuthor.identity.id}`}>
        <IconGithubBrandMemo className={styles.providerIcon} aria-label="GitHub logo" role="img" />
      </span>
    ) : (
      <span
        className={joinClasses(styles.providerMark, styles.authenticated)}
        title={`Authenticated via ${authAuthor.identity.provider}`}
        aria-label="Authenticated"
      >
        <AuthenticatedIcon />
        <span>(Authenticated)</span>
      </span>
    ));

  // Isolated and left to right, so right-to-left text around it cannot move the "@".
  const handleText = authAuthor && (
    <span className={styles.handleText} dir="ltr">
      {authAuthor.identity.id}
    </span>
  );

  return (
    <div className={styles.header}>
      <span className={joinClasses(styles.avatarSlot, "thread-spool-avatar")}>
        <PersonAvatar
          name={authAuthor?.displayName}
          src={comment.author.avatarUrl}
          defaultSrc={authAuthor ? defaultAuthenticatedAvatarUrl : defaultGuestAvatarUrl}
          size={AVATAR_SIZE}
          className={styles.avatar}
          loading="lazy"
        />
      </span>
      <div className={styles.identity}>
        <span id={nameId} className={styles.author}>
          {comment.author.displayName}
        </span>
        {(providerMark || handleAuthor || markAuthor) && (
          <span className={styles.byline}>
            {handleAuthor ? (
              // One item, so a long handle wraps without leaving its mark behind.
              <span className={styles.account}>
                {providerMark}
                {profileUrl ? (
                  <a
                    className={styles.handle}
                    href={profileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {handleText}
                  </a>
                ) : (
                  <span className={styles.handle}>{handleText}</span>
                )}
              </span>
            ) : (
              providerMark
            )}
            {markAuthor && (
              <span className={styles.authorBadge} title="Discussion author">
                Author
              </span>
            )}
          </span>
        )}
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
