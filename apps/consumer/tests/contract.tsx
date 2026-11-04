import {
  ThreadSpoolError,
  type ThreadSpoolErrorCode,
  type ThreadSpoolErrorOptions,
} from "@icouldbreathe/thread-spool";
import type {
  AvatarProps,
  CommentContentProps,
  SignInPromptProps,
  ThreadSpoolClassNames,
  ThreadSpoolComponents,
  ThreadSpoolProps,
  ThreadSpoolConfig,
} from "@icouldbreathe/thread-spool";

// This file is checked independently against the package's public declarations,
// including library declarations (skipLibCheck:false), never against src/.
const Avatar = ({ author, size, className }: AvatarProps) => (
  <span className={className} style={{ width: size, height: size }}>
    {author.displayName}
  </span>
);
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
export const components: ThreadSpoolComponents = { Avatar, CommentContent, SignInPrompt };
export const customization: Pick<ThreadSpoolProps, "classNames" | "components"> = {
  classNames,
  components,
};

const failureKind: ThreadSpoolErrorCode = "invalid-input";
const failureOptions: ThreadSpoolErrorOptions = {
  userMessage: "Translated validation",
  cause: new Error("backend"),
};
export const failure = new ThreadSpoolError(failureKind, failureOptions);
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
