import type { ThreadSpoolConfig } from "./types/config";

export const THREAD_SPOOL_DEFAULTS = {
  commentsPerPage: 10,
  repliesPerPage: 3,
  maxCommentLength: 5_000,
  maxDisplayNameLength: 80,
  editWindowMinutes: 15,
  adminUsernames: [],
} as const satisfies Required<
  Omit<ThreadSpoolConfig, "allowAnonymous">
>;
