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
  type ViewerParams,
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
    author: { kind: "guest", displayName: "Packed author" },
    body: { source: { value: "Packed content", mimeType: "text/plain" } },
    timestamps: { createdAt: "2026-10-23T00:00:00Z" },
  },
  directReplyCount: 0,
};

export const page: RootCommentPage = {
  items: [{ kind: "comment", view, replies: null }],
  hasNextPage: false,
};

export const replies: ReplySlice = { items: [], continuation: null };

export const adapter: ThreadSpoolAdapter = {
  getRootComments: async (_params: RootCommentsParams) => page,
  getReplies: async (_params: RepliesParams) => replies,
  getViewer: async (_params: ViewerParams) => ({
    id: null,
    permissions: {
      canComment: true,
      canReply: true,
      canEditOwn: false,
      canEditAny: false,
      canDeleteOwn: false,
      canDeleteAny: false,
    },
  }),
  create: async (_params: CreateCommentParams) => ({ comment: view.comment }),
  update: async (_params: UpdateCommentParams) => ({ comment: view.comment }),
  delete: async (_params: DeleteCommentParams) => {},
};

export const props: ThreadSpoolProps = {
  adapter,
  discussionId: "packed",
  session: { sessionKey: null, user: null },
  config: { allowAnonymous: true, commentsStaleTimeMs: 60_000 },
};

export const provider: ThreadSpoolProviderProps = {
  adapter,
  session: props.session,
  config: props.config,
};

export const session: ThreadSpoolSession = { sessionKey: null, user: null };

export const element = createElement(
  ThreadSpoolProvider,
  provider,
  createElement(ThreadSpool, { discussionId: "packed", ...customization }),
);

const failureCode: ThreadSpoolErrorCode = "invalid-input";

const failureOptions: ThreadSpoolErrorOptions = {
  userMessage: "Translated validation",
  cause: new Error("backend"),
};

export const failure = new ThreadSpoolError(failureCode, failureOptions);
// @ts-expect-error Backend-specific codes are not shared failure meanings.
new ThreadSpoolError("character-limit");

import { isThreadSpoolErrorCode } from "@icouldbreathe/thread-spool";
import {
  rootCommentPageSchema,
  replySliceSchema,
  validateThreadSpoolAdapter,
  commentCreateDraftSchema,
  commentUpdateDraftSchema,
  getCommentAffordances,
  type CommentAffordances,
} from "@icouldbreathe/thread-spool/schema";

export const decodedRootPage: import("@icouldbreathe/thread-spool").RootCommentPage =
  rootCommentPageSchema.parse({ items: [], hasNextPage: false });
export const decodedReplySlice: import("@icouldbreathe/thread-spool").ReplySlice =
  replySliceSchema.parse({
    items: [],
    continuation: null,
  });
export const validatedAdapter: ThreadSpoolAdapter = validateThreadSpoolAdapter(adapter);
export const decodedCreateDraft: import("@icouldbreathe/thread-spool").CommentCreateDraft =
  commentCreateDraftSchema.parse(JSON.parse("{}"));
export const decodedUpdateDraft: import("@icouldbreathe/thread-spool").CommentUpdateDraft =
  commentUpdateDraftSchema.parse(JSON.parse("{}"));
export const serverAffordances: CommentAffordances = getCommentAffordances(view.comment, undefined);
export function decodeFailureKind(
  value: unknown,
): import("@icouldbreathe/thread-spool").ThreadSpoolErrorCode | undefined {
  return isThreadSpoolErrorCode(value) ? value : undefined;
}

import {
  normalizeThreadSpoolError,
  type NormalizeThreadSpoolErrorOptions,
} from "@icouldbreathe/thread-spool";
const normalizationOptions: NormalizeThreadSpoolErrorOptions = {
  status: 403,
  code: "forbidden",
  userMessage: "Safe denial",
};
export const normalizedFailure: Error = normalizeThreadSpoolError(
  new Error("backend"),
  normalizationOptions,
);
// @ts-expect-error Backend codes require adapter-specific classification.
normalizeThreadSpoolError(null, { code: "42501" });

// @ts-expect-error Error classification uses code; kind is not an option.
normalizeThreadSpoolError(null, { kind: "forbidden" });

// @ts-expect-error Error classification uses code; type is not an option.
normalizeThreadSpoolError(null, { type: "forbidden" });
