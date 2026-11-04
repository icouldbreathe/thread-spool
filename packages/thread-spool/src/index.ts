export { default as ThreadSpool } from "./react/ThreadSpool";
export type { ThreadSpoolProps } from "./react/ThreadSpool";

export {
  ThreadSpoolProvider,
  useThreadSpoolConfig,
} from "./react/client/context/ThreadSpoolContext";
export type { ThreadSpoolProviderProps } from "./react/client/context/ThreadSpoolContext";

export {
  useThreadSpoolAdapter,
  ThreadSpoolAdapterProvider,
} from "./react/client/context/ThreadSpoolAdapterContext";
export { useThreadSpoolSession } from "./react/client/context/SessionContext";
export type { ThreadSpoolSession } from "./react/client/context/SessionContext";

export type {
  Comment,
  CommentAuthor,
  CommentBody,
  CommentTimestamps,
  CommentView,
  CommentSortBy,
  CommentCreateDraft,
  CommentUpdateDraft,
  ViewerCommentPolicy,
  DiscussionAuthorIdentity,
  ThreadSpoolAdapter,
  RootCommentsParams,
  RepliesParams,
  CreateCommentParams,
  UpdateCommentParams,
  DeleteCommentParams,
  ThreadSpoolConfig,
  ThreadSpoolViewer,
} from "./core/types";

export type {
  AvatarProps,
  CommentContentProps,
  SignInPromptProps,
  ThreadSpoolClassNames,
  ThreadSpoolComponents,
} from "./react/ui/types";

export { ThreadSpoolError, isThreadSpoolErrorCode } from "./core/errors";
export type { ThreadSpoolErrorCode, ThreadSpoolErrorOptions } from "./core/errors";

export type { CommentNode, ReplySlice, RootCommentPage } from "./core/models/commentTree";

export { normalizeThreadSpoolError } from "./transport/httpErrors";
export type { NormalizeThreadSpoolErrorOptions } from "./transport/httpErrors";
