import type { ThreadSpoolConfig } from "./config";

export const THREAD_SPOOL_DEFAULTS = {
  allowAnonymous: false,
  showProviderBadge: true,
  identityProviders: {},
  showHandle: true,
  showAuthorBadge: true,
  defaultAuthenticatedAvatarUrl: null,
  defaultGuestAvatarUrl: null,
  sortOptions: [
    { value: "newest", label: "Newest" },
    { value: "oldest", label: "Oldest" },
  ],
  commentsPerPage: 10,
  replyPreviewSize: 3,
  replyFetchSize: 15,
  replyRevealIncrement: 5,
  maxReplyDepth: null,
  maxIndentationDepth: 3,
  maxCommentLength: 5_000,
  maxDisplayNameLength: 80,
  inputMimeType: "text/markdown",
  formHelp: null,
  commentsStaleTimeMs: 30_000,
  policyCacheTimeMs: 5 * 60 * 1000,
} as const satisfies Required<ThreadSpoolConfig>;
