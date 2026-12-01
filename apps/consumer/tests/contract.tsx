import {
  ThreadSpoolError,
  type ThreadSpoolErrorCode,
  type ThreadSpoolErrorOptions,
} from "@icouldbreathe/thread-spool";
import type {
  CommentNode,
  DiscussionOwner,
  ThreadSpoolSession,
  ThreadSpoolProviderProps,
  ThreadSpoolAdapter,
  CommentContentProps,
  SignInPromptProps,
  ThreadSpoolClassNames,
  ThreadSpoolComponents,
  ThreadSpoolProps,
  ThreadSpoolConfig,
} from "@icouldbreathe/thread-spool";

// This file is checked independently against the package's public declarations,
// including library declarations (skipLibCheck:false), never against src/.
const CommentContent = ({ comment, className }: CommentContentProps) => (
  <div className={className}>{comment.body.source.value}</div>
);

const SignInPrompt = ({ onSignIn, className }: SignInPromptProps) => (
  <button className={className} onClick={() => void onSignIn()}>
    Sign in
  </button>
);

export const classNames: ThreadSpoolClassNames = {
  root: "host-root",
  comment: "host-comment",
  form: "host-form",
  reply: "host-reply",
};

export const components: ThreadSpoolComponents = { CommentContent, SignInPrompt };

export const customization: Pick<ThreadSpoolProps, "classNames" | "components"> = {
  classNames,
  components,
};

const discussionOwner: DiscussionOwner = { provider: "github", id: "article-author" };

export const discussionIdentity: Pick<ThreadSpoolProps, "discussionId" | "discussionOwner"> = {
  discussionId: "article-comments",
  discussionOwner,
};

const failureCode: ThreadSpoolErrorCode = "invalid-input";

const failureOptions: ThreadSpoolErrorOptions = {
  userMessage: "Translated validation",
  cause: new Error("backend"),
};

export const failure = new ThreadSpoolError(failureCode, failureOptions);
// @ts-expect-error Backend-specific codes are not shared failure meanings.
new ThreadSpoolError("character-limit");

export const freshnessConfig: ThreadSpoolConfig = {
  allowAnonymous: true,
  commentsStaleTimeMs: 60_000,
};

// Cache infrastructure is private in both integration modes.
// @ts-expect-error Hosts cannot supply a cache client.
export const cacheProp: ThreadSpoolProps["queryClient"] = undefined;

// @ts-expect-error Providers own their cache client.
export const providerCacheProp: import("@icouldbreathe/thread-spool").ThreadSpoolProviderProps["queryClient"] =
  undefined;

// @ts-expect-error There is no replacement public prefetch interface.
export type RemovedSSRProps = import("@icouldbreathe/thread-spool").ThreadSpoolSSRProps;

// @ts-expect-error Unfinished input persistence is no longer configurable.
export const removedDraftOption: ThreadSpoolConfig["draftsEnabled"] = false;

export const avatarConfig: ThreadSpoolConfig = {
  defaultAuthenticatedAvatarUrl: "/member.svg",
  defaultGuestAvatarUrl: "/guest.svg",
};

export const picturedGuest: import("@icouldbreathe/thread-spool").CommentAuthor = {
  type: "guest",
  displayName: "Visitor",
  avatarUrl: "/visitor.svg",
};

// @ts-expect-error Pictures are data; there is no avatar component to replace.
export type RemovedAvatarProps = import("@icouldbreathe/thread-spool").AvatarProps;

// @ts-expect-error The removed avatar replacement has no compatibility slot.
export type RemovedAvatarSlot = ThreadSpoolComponents["Avatar"];

export const treeConfig: ThreadSpoolConfig = {
  allowAnonymous: true,
  commentsPerPage: 10,
  replyPreviewSize: 3,
  replyFetchSize: 15,
  replyRevealIncrement: 5,
  maxReplyDepth: null,
  maxIndentationDepth: 3,
};

export const continuationFailure = new ThreadSpoolError("invalid-continuation");

// @ts-expect-error Numeric reply-page configuration was replaced.
export type RemovedReplyPageSize = ThreadSpoolConfig["repliesPerPage"];

// @ts-expect-error The superseded result type has no compatibility alias.
export type RemovedCommentPage = import("@icouldbreathe/thread-spool").CommentPage;

// @ts-expect-error Adapters expose bounded root/reply operations directly.
export type RemovedList = import("@icouldbreathe/thread-spool").ThreadSpoolAdapter["list"];

import { isThreadSpoolErrorCode } from "@icouldbreathe/thread-spool";
import { rootCommentPageSchema, replySliceSchema } from "@icouldbreathe/thread-spool/schema";

export const decodedRootPage: import("@icouldbreathe/thread-spool").RootCommentPage =
  rootCommentPageSchema.parse({ items: [], page: 1, hasNextPage: false });
export const decodedReplySlice: import("@icouldbreathe/thread-spool").ReplySlice =
  replySliceSchema.parse({
    items: [],
    continuation: null,
  });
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

export const tombstone: CommentNode = {
  kind: "tombstone",
  id: "removed",
  parentId: null,
  directReplyCount: 1,
  replies: null,
};
// @ts-expect-error The former deleted discriminant has no compatibility alias.
export const removedDeletedVariant: CommentNode = { ...tombstone, kind: "deleted" };

export function inspectReadonlyModelCollections(
  page: import("@icouldbreathe/thread-spool").RootCommentPage,
  slice: import("@icouldbreathe/thread-spool").ReplySlice,
) {
  // @ts-expect-error Inferred root collections retain readonly items.
  page.items.push(tombstone);
  // @ts-expect-error Inferred reply collections retain readonly items.
  slice.items.push(tombstone);
  // @ts-expect-error Root elements retain the inferred node shape in declarations.
  void page.items[0].missingField;
  // @ts-expect-error Reply elements retain the inferred node shape in declarations.
  void slice.items[0].missingField;
}

export const anonymousSession: ThreadSpoolSession = { sessionKey: null, viewer: null };

export function selfContainedSession(adapter: ThreadSpoolAdapter): ThreadSpoolProps {
  return { discussionId: "session-contract", adapter, session: anonymousSession };
}

export function anonymousProvider(adapter: ThreadSpoolAdapter): ThreadSpoolProviderProps {
  return { adapter };
}

export const surroundingDiscussion: ThreadSpoolProps = { discussionId: "session-contract" };

// @ts-expect-error A section using surrounding providers cannot supply session integration.
export const misplacedSession: ThreadSpoolProps = {
  discussionId: "invalid",
  session: anonymousSession,
};

// @ts-expect-error Configuration without an adapter belongs to a surrounding provider.
export const misplacedConfig: ThreadSpoolProps = {
  discussionId: "invalid",
  config: { allowAnonymous: true },
};

// @ts-expect-error A supplied session must explicitly identify the viewer or anonymous visitor.
export const incompleteSession: ThreadSpoolSession = { sessionKey: null };

// @ts-expect-error A supplied session must include its policy-cache scope.
export const unscopedSession: ThreadSpoolSession = { viewer: null };

type FlatSessionFields = "sessionKey" | "viewer" | "onSignIn" | "onSignOut";
type AssertNever<Value extends never> = Value;
export type RemovedFlatSessionProps = AssertNever<
  Extract<keyof ThreadSpoolProviderProps, FlatSessionFields>
>;
