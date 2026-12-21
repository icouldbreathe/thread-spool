import type { CommentSortBy } from "./adapter";
import type { CommentMimeType } from "./models/comment";

/** One order the reader can pick. The adapter receives `value` as `sortBy`. */
export interface CommentSortOption {
  value: CommentSortBy;
  label: string;
}

/** One row of the formatting list in the comment forms' help. */
export interface FormHelpFormat {
  /** What it produces, such as "Bold". */
  label: string;
  /** What the writer types to get it, such as "**text**". */
  syntax: string;
}

/** Prose in the comment forms' help, such as discussion rules. */
export interface FormHelpInformation {
  title: string;
  /** Plain text. Line breaks are kept, and a blank line starts a new paragraph. */
  body: string;
}

export interface FormHelpFormatting {
  title: string;
  /** Syntax your comment renderer supports. */
  formats: readonly FormHelpFormat[];
}

/** What the comment forms' help shows. Give it one section or both. */
export interface FormHelp {
  information?: FormHelpInformation;
  /** Listed below the information. */
  formatting?: FormHelpFormatting;
}

/** How comment headers present the provider of an author's profile. */
export interface IdentityProviderDetails {
  /** The provider's name as readers see and hear it. */
  label: string;
  /**
   * An image URL for the logo. Only its shape is drawn, in grey, so use a transparent ground.
   * An image from another origin needs CORS headers. Defaults to a globe.
   */
  iconUrl?: string;
}

export type ShownProfiles = "all" | "first" | "none";

export interface ThreadSpoolConfig {
  /** Whether an unauthenticated visitor may submit with a display name. Defaults to false. */
  allowAnonymous?: boolean;

  /** Whether comment headers mark every signed-in author "Signed in". Defaults to true. */
  showSignedInMark?: boolean;
  /**
   * An image URL for the signed-in mark, with the same needs as a provider's `iconUrl`. Null, the
   * default, uses the library's own mark.
   */
  signedInMarkUrl?: string | null;
  /**
   * Which of an author's profiles comment headers show. "first" is the first that the backend
   * sends. Defaults to "all".
   */
  profiles?: ShownProfiles;
  /**
   * Names and logos of providers, keyed by a profile's `provider`. An unlisted one shows its id
   * and a globe. Defaults to none.
   */
  identityProviders?: Readonly<Record<string, IdentityProviderDetails>>;
  /**
   * Whether a signed-in author with no profile on show, and no `tag` from the backend, gets a
   * nickname such as "#cozy-otter". Defaults to true.
   */
  showGeneratedTag?: boolean;
  /** Whether comments by the discussion owner are marked "Author". Defaults to true. */
  showAuthorBadge?: boolean;

  /** Whether a tall comment is cut short, with a "Show more" button. Defaults to true. */
  collapseLongComments?: boolean;
  /**
   * The lines of a long comment that stay in view. A comment collapses only when it runs a
   * quarter past them. A whole number of at least 1. Defaults to 14.
   */
  collapsedCommentLines?: number;

  /**
   * A picture for a signed-in person whose own is missing or fails to load. Null, the default,
   * shows an initial.
   */
  defaultAuthenticatedAvatarUrl?: string | null;
  /**
   * A picture for a guest whose own is missing or fails to load. Null, the default, shows a
   * silhouette.
   */
  defaultGuestAvatarUrl?: string | null;

  /** The longest comment, in characters, that the forms accept. Defaults to 2000. */
  maxCommentLength?: number;

  /** The longest guest name, in characters. Defaults to 30. */
  maxDisplayNameLength?: number;

  /**
   * The orders offered for top-level comments, in the order shown. Must contain `newest`, which
   * is selected first. Defaults to newest and oldest.
   */
  sortOptions?: readonly CommentSortOption[];

  /** Top-level comments per page. Defaults to 5. */
  commentsPerPage?: number;

  /**
   * Direct replies requested with each top-level comment. Zero shows none until a reader
   * opens them. Defaults to 3.
   */
  replyPreviewSize?: number;
  /** The most direct replies one `getReplies` call returns. Defaults to 15. */
  replyFetchSize?: number;
  /** Replies shown by one press of "Load more replies". Defaults to 5. */
  replyRevealIncrement?: number;
  /**
   * How deeply replies may nest, where a top-level comment is 0. Null, the default, sets no
   * limit.
   */
  maxReplyDepth?: number | null;
  /**
   * How many levels of nested replies are indented. Deeper ones stay at that indentation.
   * Defaults to 3.
   */
  maxIndentationDepth?: number;

  /** The MIME type the forms set on a comment's source. Defaults to "text/markdown". */
  inputMimeType?: CommentMimeType;

  /**
   * Help for writers, opened by a "?" button in the forms. Defaults to null, which shows no
   * button.
   *
   * @example
   * formHelp: {
   *   information: { title: "Discussion rules", body: "Be kind.\nStay on topic." },
   *   formatting: {
   *     title: "Formatting",
   *     formats: [
   *       { label: "Bold", syntax: "**text**" },
   *       { label: "Quote", syntax: "> text" },
   *     ],
   *   },
   * }
   */
  formHelp?: FormHelp | null;

  /** How long comment and reply data stays fresh, in ms. Defaults to 30 seconds. Does not poll. */
  commentsStaleTimeMs?: number;

  /** How long what the viewer may do is cached, in ms. Defaults to 5 minutes. */
  viewerCacheTimeMs?: number;
}
