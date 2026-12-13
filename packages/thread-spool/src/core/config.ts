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
  /** Heads the section. */
  title: string;
  /** Plain text. Line breaks are kept, and a blank line starts a new paragraph. */
  body: string;
}

/** The formatting section of the comment forms' help. */
export interface FormHelpFormatting {
  /** Heads the section. */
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
   * An image URL for the provider's logo. Only its shape is drawn, in grey, so supply
   * one on a transparent ground; one from another origin needs CORS headers. Without
   * a logo, a globe stands in. A logo that fails to load leaves its space empty.
   */
  iconUrl?: string;
}

/** Which of an author's profiles a comment header shows. */
export type ShownProfiles = "all" | "first" | "none";

export interface ThreadSpoolConfig {
  /** Whether an unauthenticated visitor may submit with a display name. Defaults to false. */
  allowAnonymous?: boolean;

  /**
   * Whether comment headers mark every signed-in author "Signed in". It says that they
   * signed in, not that anyone checked who they are. Defaults to true.
   */
  showSignedInMark?: boolean;
  /**
   * An image URL to draw as the signed-in mark, drawn as a provider's logo is. Null,
   * the default, leaves the library's check in a disc.
   */
  signedInMarkUrl?: string | null;
  /**
   * Which of an author's profiles comment headers show: all of them, the first the
   * backend sends, or none. Defaults to "all".
   */
  profiles?: ShownProfiles;
  /**
   * Providers keyed by id, as in a profile's `provider`. The library knows none: an
   * unlisted provider is named by its id and led by a globe.
   */
  identityProviders?: Readonly<Record<string, IdentityProviderDetails>>;
  /**
   * Whether a signed-in author with no profile on show, and no `tag` from the backend,
   * gets a nickname made from their account id, such as "#cozy-otter". Defaults to true.
   */
  showGeneratedTag?: boolean;
  /** Whether comments by the discussion owner are marked "Author". Defaults to true. */
  showAuthorBadge?: boolean;

  /**
   * Whether a long comment is cut short, with a fade and a "Show more" button. A body
   * is as long as its height: a few characters can render tall. Defaults to true.
   */
  collapseLongComments?: boolean;
  /**
   * The lines of a long comment that stay in view. A comment collapses only when it
   * runs a quarter past them, so the button never hides just a line or two. A whole
   * number of at least 1. Defaults to 14.
   */
  collapsedCommentLines?: number;

  /**
   * A picture for a signed-in author or viewer whose own is missing or fails to
   * load. Null, the default, leaves the library's initial.
   */
  defaultAuthenticatedAvatarUrl?: string | null;
  /**
   * A picture for a guest author whose own is missing or fails to load. Null, the
   * default, leaves the library's silhouette.
   */
  defaultGuestAvatarUrl?: string | null;

  /** Maximum number of characters allowed in a comment. */
  maxCommentLength?: number;

  /** Maximum number of characters allowed in an anonymous display name. */
  maxDisplayNameLength?: number;

  /**
   * The orders offered for top-level comments, in the order shown. It must contain
   * `newest`, which is selected to begin with and which a new comment returns the
   * reader to. Add `oldest` and any orders of your own beside it. Defaults to newest
   * and oldest.
   */
  sortOptions?: readonly CommentSortOption[];

  /** Number of top-level comments to request per page. */
  commentsPerPage?: number;

  /** Direct replies included with each root; zero leaves the collection unread. */
  replyPreviewSize?: number;
  /** Maximum direct replies fetched by a parent read. */
  replyFetchSize?: number;
  /** Additional replies revealed by one action. */
  replyRevealIncrement?: number;
  /** Structural reply depth; roots are zero and null means unlimited. */
  maxReplyDepth?: number | null;
  /** Visual indentation cap, independent of structural depth. */
  maxIndentationDepth?: number;

  /** The MIME type for drafts created by the UI. */
  inputMimeType?: CommentMimeType;

  /**
   * Help for writers, opened by a "?" button in the composer, reply and edit
   * forms: any information, then any formatting, each under its title. The titles
   * also name the button. Defaults to null, which shows no button.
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

  /** How long comment and reply data stays fresh, in ms. Default is 30 seconds; does not enable polling. */
  commentsStaleTimeMs?: number;

  /** How long (in ms) to cache what the viewer may do before refetching. Default is 5 minutes. */
  viewerCacheTimeMs?: number;
}
