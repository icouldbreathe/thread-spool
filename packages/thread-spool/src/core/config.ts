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

/** How comment headers present a sign-in provider. */
export interface IdentityProviderDetails {
  /** The provider's name as readers see and hear it. */
  label: string;
  /**
   * An image URL for the provider's logo. Only its shape is drawn, in grey, so supply
   * one on a transparent ground; one from another origin needs CORS headers. Without
   * a logo, or if it fails to load, a check in a disc stands in.
   */
  iconUrl?: string;
}

/** Where a comment header puts the provider's mark. */
export type ProviderBadgePlacement = "handle" | "name";

export interface ThreadSpoolConfig {
  /** Whether an unauthenticated visitor may submit with a display name. Defaults to false. */
  allowAnonymous?: boolean;

  /** Whether comment headers mark the author's sign-in provider. Defaults to true. */
  showProviderBadge?: boolean;
  /**
   * Where the provider's mark stands: "handle" puts it before the handle in place of
   * its "@", and "name" puts it after the display name, leaving the handle its "@".
   * Without a handle the mark follows the name either way. Defaults to "name".
   */
  providerBadgePlacement?: ProviderBadgePlacement;
  /**
   * Sign-in providers keyed by id, as in an author's `identity.provider`. The library
   * knows none: an unlisted provider is named by its id and marked with a check in a
   * disc.
   */
  identityProviders?: Readonly<Record<string, IdentityProviderDetails>>;
  /**
   * Whether comment headers show the author's handle, which links to their profile
   * when there is one. Defaults to true.
   */
  showHandle?: boolean;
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
   * The orders offered for top-level comments; the first is selected to begin with.
   * Defaults to newest and oldest.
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

  /** How long (in ms) to cache the viewer policy before refetching. Default is 5 minutes. */
  policyCacheTimeMs?: number;
}
