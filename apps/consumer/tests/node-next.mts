import {
  ThreadSpoolError,
  type ThreadSpoolErrorCode,
  type ThreadSpoolErrorOptions,
} from "@icouldbreathe/thread-spool";
import { createElement } from "react";
import {
  ThreadSpool,
  ThreadSpoolProvider,
  type CommentView,
  type RootCommentPage,
  type ReplySlice,
  type RootCommentsParams,
  type RepliesParams,
  type CreateCommentParams,
  type UpdateCommentParams,
  type DeleteCommentParams,
  type ThreadSpoolAdapter,
  type ThreadSpoolProviderProps,
  type ThreadSpoolProps,
  type ThreadSpoolSession,
} from "@icouldbreathe/thread-spool";
import { customization } from "./contract.js";

// Compile real public contracts against the installed archive, with library
// checking enabled and no repository aliases or ambient CSS declarations.
export const view: CommentView = {
  comment: {
    id: "root",
    parentId: null,
    author: { type: "guest", displayName: "Packed author" },
    body: { source: { value: "Packed content", mimeType: "text/plain" } },
    timestamps: { createdAt: "2026-10-23T00:00:00Z" },
  },
  directReplyCount: 0,
};
export const page: RootCommentPage = {
  items: [{ kind: "comment", view, replies: null }],
  page: 1,
  hasNextPage: false,
};
export const replies: ReplySlice = { items: [], continuation: null };
export const adapter: ThreadSpoolAdapter = {
  getRootComments: async (_params: RootCommentsParams) => page,
  getReplies: async (_params: RepliesParams) => replies,
  getViewerCommentPolicy: async () => ({
    identity: null,
    canModerate: false,
    editWindowSeconds: 300,
  }),
  create: async (_params: CreateCommentParams) => view,
  update: async (_params: UpdateCommentParams) => view,
  delete: async (_params: DeleteCommentParams) => {},
};
export const props: ThreadSpoolProps = {
  adapter,
  discussionId: "packed",
  sessionKey: null,
  config: { allowAnonymous: true, commentsStaleTimeMs: 60_000 },
};
export const provider: ThreadSpoolProviderProps = { ...props, adapter, sessionKey: null };
export const session: ThreadSpoolSession = { sessionKey: null, viewer: null };
export const element = createElement(
  ThreadSpoolProvider,
  provider,
  createElement(ThreadSpool, { discussionId: "packed", ...customization }),
);

const failureKind: ThreadSpoolErrorCode = "invalid-input";
const failureOptions: ThreadSpoolErrorOptions = {
  userMessage: "Translated validation",
  cause: new Error("backend"),
};
export const failure = new ThreadSpoolError(failureKind, failureOptions);
// @ts-expect-error Backend-specific codes are not shared failure meanings.
new ThreadSpoolError("character-limit");
