import { memo } from "react";
import type { Comment } from "@/core/models/comment";
import type { DiscussionOwner } from "@/core/policy";
import type { ProviderBadgePlacement, ThreadSpoolConfig } from "@/core/config";
import { THREAD_SPOOL_DEFAULTS } from "@/core/defaults";
import IconVerified from "@/react/ui/primitives/icons/IconVerified";
import { joinClasses } from "../../utils/classNames";
import { PersonAvatar } from "../../primitives/PersonAvatar";
import { ProviderLogo } from "./ProviderLogo";
import styles from "./card.module.css";

/** The picture's intrinsic size; the slot owns the box. */
const AVATAR_SIZE = 32;

export interface CommentHeaderProps {
  /** The comment whose author is shown. */
  comment: Comment;
  /** The discussion's owner. A comment by this account is marked "Author". */
  discussionOwner?: DiscussionOwner;
  /** Put on the author's name, for the card and its actions to refer to. */
  nameId?: string;
  /** A picture for a signed-in author whose own is missing or fails to load. */
  defaultAuthenticatedAvatarUrl?: string | null;
  /** A picture for a guest author whose own is missing or fails to load. */
  defaultGuestAvatarUrl?: string | null;
  /** Whether to mark the sign-in provider the author used. Defaults to true. */
  showProviderBadge?: boolean;
  /** Where the provider mark stands: before the handle, or after the name. Defaults to "name". */
  providerBadgePlacement?: ProviderBadgePlacement;
  /** The label and logo of each sign-in provider, keyed by id. Defaults to none. */
  identityProviders?: ThreadSpoolConfig["identityProviders"];
  /** Whether to show the author's handle, which links to their profile when there is one. Defaults to true. */
  showHandle?: boolean;
  /** Whether to mark the discussion owner's comments "Author". Defaults to true. */
  showAuthorBadge?: boolean;
}

export const CommentHeader = memo(function CommentHeader({
  comment,
  discussionOwner,
  nameId,
  defaultAuthenticatedAvatarUrl,
  defaultGuestAvatarUrl,
  showProviderBadge = true,
  providerBadgePlacement = THREAD_SPOOL_DEFAULTS.providerBadgePlacement,
  identityProviders = THREAD_SPOOL_DEFAULTS.identityProviders,
  showHandle = true,
  showAuthorBadge = true,
}: CommentHeaderProps) {
  const authAuthor = comment.author.type === "authenticated" ? comment.author : null;
  const profileUrl = authAuthor?.identity.profileUrl;

  const isDiscussionAuthor =
    authAuthor != null &&
    Boolean(
      discussionOwner &&
        authAuthor.identity.provider === discussionOwner.provider &&
        authAuthor.identity.id === discussionOwner.id,
    );

  const handleAuthor = showHandle ? authAuthor : null;
  const markAuthor = showAuthorBadge && isDiscussionAuthor;

  const provider = authAuthor?.identity.provider;
  // Own entries only: a provider may be named like something every object has.
  const listed =
    provider && Object.hasOwn(identityProviders, provider)
      ? identityProviders[provider]
      : undefined;
  const providerName = listed?.label ?? provider;
  const logoUrl = listed?.iconUrl;
  // Stands for a provider the host gives no logo, or one whose logo fails to load.
  const verifiedGlyph = <IconVerified className={styles.providerGlyph} aria-hidden="true" />;

  // Names the provider the account signed in with. It follows the name when asked to
  // or where there is no handle; otherwise it leads the handle, in the place of the "@".
  // Inside the handle's link it has no tooltip of its own: the handle's names both.
  const renderProviderMark = (tooltip: boolean) =>
    showProviderBadge &&
    provider && (
      <span
        className={styles.providerMark}
        role="img"
        aria-label={providerName}
        title={tooltip ? providerName : undefined}
      >
        {logoUrl ? <ProviderLogo url={logoUrl} fallback={verifiedGlyph} /> : verifiedGlyph}
      </span>
    );
  const providerMark = renderProviderMark(true);

  const markFollowsName =
    Boolean(providerMark) && (providerBadgePlacement === "name" || !handleAuthor);
  const markLeadsHandle = Boolean(providerMark) && !markFollowsName;

  // Isolated and left to right, so right-to-left text around it cannot move the "@".
  const handleText = authAuthor && (
    <>
      {markLeadsHandle && renderProviderMark(false)}
      <span className={markLeadsHandle ? undefined : styles.handleText} dir="ltr">
        {authAuthor.identity.id}
      </span>
    </>
  );
  const handleTitle = authAuthor ? `${authAuthor.identity.id} on ${providerName}` : undefined;
  const name = (
    <span id={nameId} className={styles.author}>
      {comment.author.displayName}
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
        {markFollowsName ? (
          <span className={styles.nameLine}>
            {name}
            {providerMark}
          </span>
        ) : (
          name
        )}
        {(handleAuthor || markAuthor) && (
          <span className={styles.byline}>
            {handleAuthor &&
              // One item, mark included, so a long handle wraps without leaving it behind.
              (profileUrl ? (
                <a
                  className={styles.handle}
                  href={profileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={handleTitle}
                >
                  {handleText}
                </a>
              ) : (
                <span className={styles.handle} title={handleTitle}>
                  {handleText}
                </span>
              ))}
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
