import type { CommentMimeType } from "./comment";

export interface ThreadSpoolConfig {
  /** Whether an unauthenticated visitor may submit a comment with a name/email. */
  allowAnonymous: boolean;

  /** Maximum number of characters allowed in a comment. */
  maxCommentLength?: number;

  /** Maximum number of characters allowed in an anonymous display name. */
  maxDisplayNameLength?: number;

  /** Number of top-level comments to request per page. */
  commentsPerPage?: number;

  /** Number of replies to request per reply page. */
  repliesPerPage?: number;

  /** The MIME type for drafts created by the UI. */
  inputMimeType?: CommentMimeType;

  /** How long comment and reply data stays fresh, in ms. Default is 30 seconds; does not enable polling. */
  commentsStaleTimeMs?: number;

  /** How long (in ms) to cache the viewer policy before refetching. Default is 5 minutes. */
  policyCacheTimeMs?: number;

  /** Whether the comment form persists drafts to local storage. Default is true. */
  draftsEnabled?: boolean;
}
