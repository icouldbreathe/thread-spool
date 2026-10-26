import { OperationError, type OperationErrorKind, type OperationErrorOptions } from "@icouldbreathe/thread-spool";
import { createElement } from "react";
import { QueryClient } from "@tanstack/react-query";
import {
  ThreadSpool,
  ThreadSpoolProvider,
  prefetchThreadSpoolQueries,
  type CommentView,
  type CommentPage,
  type ThreadSpoolAdapter,
  type ThreadSpoolProviderProps,
  type ThreadSpoolSSRProps,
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
export const page: CommentPage = { comments: [view], page: 1, totalPages: 1 };
export const adapter: ThreadSpoolAdapter = {
  list: async () => page,
  listFirstRepliesBatch: async () => ({}),
  getViewerCommentPolicy: async () => ({ identity: null, canModerate: false, editWindowSeconds: 300 }),
  create: async () => view,
  update: async () => view,
  delete: async () => {},
};
export const queryClient = new QueryClient();
export const props: ThreadSpoolSSRProps = { adapter, discussionId: "packed", sessionKey: null, config: { allowAnonymous: true, commentsStaleTimeMs: 60_000 } };
export const provider: ThreadSpoolProviderProps = { ...props, sessionKey: null, queryClient };
export const session: ThreadSpoolSession = { sessionKey: null, viewer: null };
export const prepare = () => prefetchThreadSpoolQueries(queryClient, props);
export const element = createElement(ThreadSpoolProvider, provider,
  createElement(ThreadSpool, { discussionId: "packed", ...customization }));

const failureKind: OperationErrorKind = "invalid-input";
const failureOptions: OperationErrorOptions = { userMessage: "Translated validation", cause: new Error("backend") };
export const failure = new OperationError(failureKind, failureOptions);
// @ts-expect-error Backend-specific codes are not shared failure meanings.
new OperationError("character-limit");
