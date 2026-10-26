import type { ThreadSpoolConfig } from "./types/config";

export const THREAD_SPOOL_DEFAULTS = {
  commentsPerPage: 10,
  repliesPerPage: 3,
  maxCommentLength: 5_000,
  maxDisplayNameLength: 80,
  inputMimeType: "text/markdown",
  commentsStaleTimeMs: 30_000,
  policyCacheTimeMs: 5 * 60 * 1000,
  draftsEnabled: true,
} as const satisfies Required<
  Omit<ThreadSpoolConfig, "allowAnonymous">
>;
