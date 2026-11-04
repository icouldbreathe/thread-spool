import type { ThreadSpoolConfig } from "./types/config";

export const THREAD_SPOOL_DEFAULTS = {
  commentsPerPage: 10,
  replyPreviewSize: 3,
  replyFetchSize: 15,
  replyRevealIncrement: 5,
  maxReplyDepth: null,
  maxIndentationDepth: 3,
  maxCommentLength: 5_000,
  maxDisplayNameLength: 80,
  inputMimeType: "text/markdown",
  commentsStaleTimeMs: 30_000,
  policyCacheTimeMs: 5 * 60 * 1000,
} as const satisfies Required<Omit<ThreadSpoolConfig, "allowAnonymous">>;
