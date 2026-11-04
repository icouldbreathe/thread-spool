import type { CommentMimeType } from "./models/comment";

export interface ThreadSpoolConfig {
  /** Whether an unauthenticated visitor may submit with a display name. Defaults to false. */
  allowAnonymous?: boolean;

  /** Maximum number of characters allowed in a comment. */
  maxCommentLength?: number;

  /** Maximum number of characters allowed in an anonymous display name. */
  maxDisplayNameLength?: number;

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

  /** How long comment and reply data stays fresh, in ms. Default is 30 seconds; does not enable polling. */
  commentsStaleTimeMs?: number;

  /** How long (in ms) to cache the viewer policy before refetching. Default is 5 minutes. */
  policyCacheTimeMs?: number;
}
