import { memo } from "react";
import type { AuthorProfile, Comment } from "@/core/models/comment";
import type { ProfilePrefix, ThreadSpoolConfig } from "@/core/config";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import IconVerified from "@/react/ui/primitives/icons/IconVerified";
import { joinClasses } from "../../utils/classNames";
import { PersonAvatar } from "../../primitives/PersonAvatar";
import { HostIcon } from "./HostIcon";
import { generatedTag } from "./generatedTag";
import styles from "./card.module.css";

/** The picture's intrinsic size; the slot owns the box. */
const AVATAR_SIZE = 32;

export interface CommentHeaderProps {
  /** The comment whose author is shown. */
  comment: Comment;
  /** The discussion owner's account id. A comment by this account is marked "Author". */
  discussionOwnerId?: string;
  /** Put on the author's name, for the card and its actions to refer to. */
  nameId?: string;
  /** A picture for a signed-in author whose own is missing or fails to load. */
  defaultAuthenticatedAvatarUrl?: string | null;
  /** A picture for a guest author whose own is missing or fails to load. */
  defaultGuestAvatarUrl?: string | null;
  /** Whether to mark a signed-in author "Signed in". Defaults to true. */
  showSignedInMark?: boolean;
  /** An image URL for that mark, in place of the library's check in a disc. */
  signedInMarkUrl?: string | null;
  /** Whether to show the author's profiles. Defaults to true. */
  showProfiles?: boolean;
  /** What leads each profile: its provider's logo, or "@". Defaults to "icon". */
  profilePrefix?: ProfilePrefix;
  /** The label and logo of each provider, keyed by id. Defaults to none. */
  identityProviders?: ThreadSpoolConfig["identityProviders"];
  /** Whether to make a nickname for an account with no profile or tag to show. Defaults to true. */
  showGeneratedTag?: boolean;
  /** Whether to mark the discussion owner's comments "Author". Defaults to true. */
  showAuthorBadge?: boolean;
}

export const CommentHeader = memo(function CommentHeader({
  comment,
  discussionOwnerId,
  nameId,
  defaultAuthenticatedAvatarUrl,
  defaultGuestAvatarUrl,
  showSignedInMark = true,
  signedInMarkUrl,
  showProfiles = true,
  profilePrefix = THREAD_SPOOL_DEFAULTS.profilePrefix,
  identityProviders = THREAD_SPOOL_DEFAULTS.identityProviders,
  showGeneratedTag = true,
  showAuthorBadge = true,
}: CommentHeaderProps) {
  const authAuthor = comment.author.type === "authenticated" ? comment.author : null;

  const markAuthor = showAuthorBadge && authAuthor != null && authAuthor.id === discussionOwnerId;

  const profiles = (showProfiles && authAuthor?.profiles) || [];
  // Where no profile shows, a tag tells accounts apart: the backend's, else a made one.
  const tagged = authAuthor && profiles.length === 0 ? authAuthor : null;
  const sentTag = tagged?.tag;
  const madeTag = tagged && !sentTag && showGeneratedTag ? generatedTag(tagged.id) : undefined;

  const signedInMark = authAuthor && showSignedInMark && (
    <span className={styles.signedInMark} role="img" aria-label="Signed in" title="Signed in">
      {signedInMarkUrl ? (
        <HostIcon url={signedInMarkUrl} />
      ) : (
        <IconVerified className={styles.glyph} aria-hidden="true" />
      )}
    </span>
  );
  const name = (
    <span id={nameId} className={styles.author}>
      {comment.author.displayName}
    </span>
  );

  const renderProfile = ({ provider, handle, url }: AuthorProfile, index: number) => {
    // Own entries only: a provider may be named like something every object has.
    const listed = Object.hasOwn(identityProviders, provider)
      ? identityProviders[provider]
      : undefined;
    const providerName = listed?.label ?? provider;
    const iconUrl = profilePrefix === "icon" ? listed?.iconUrl : undefined;
    // One item, icon included, so a long handle wraps without leaving it behind.
    const content = (
      <>
        {iconUrl && (
          <span className={styles.profileIcon} role="img" aria-label={providerName}>
            <HostIcon url={iconUrl} />
          </span>
        )}
        {/* Isolated and left to right, so right-to-left text around it cannot move the "@". */}
        <span className={iconUrl ? undefined : styles.handleText} dir="ltr">
          {handle}
        </span>
      </>
    );
    const title = `${handle} on ${providerName}`;
    return url ? (
      <a
        key={index}
        className={styles.profile}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        title={title}
      >
        {content}
      </a>
    ) : (
      <span key={index} className={styles.profile} title={title}>
        {content}
      </span>
    );
  };

  return (
    <div className={styles.header}>
      <span className={joinClasses(styles.avatarSlot, "thread-spool-avatar")}>
        <PersonAvatar
          name={authAuthor?.displayName}
          accountId={authAuthor?.id}
          src={comment.author.avatarUrl}
          defaultSrc={authAuthor ? defaultAuthenticatedAvatarUrl : defaultGuestAvatarUrl}
          size={AVATAR_SIZE}
          className={styles.avatar}
          loading="lazy"
        />
      </span>
      <div className={styles.identity}>
        {signedInMark ? (
          <span className={styles.nameLine}>
            {name}
            {signedInMark}
          </span>
        ) : (
          name
        )}
        {(profiles.length > 0 || sentTag || madeTag || markAuthor) && (
          <span className={styles.byline}>
            {profiles.map(renderProfile)}
            {sentTag && (
              <span className={styles.tag} dir="auto">
                {sentTag}
              </span>
            )}
            {madeTag && (
              <span className={styles.tag} dir="ltr" title="Automatic nickname">
                {madeTag}
              </span>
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
