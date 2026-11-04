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

export { OperationError } from "./core/errors";
export type { OperationErrorKind, OperationErrorOptions } from "./core/errors";

export type { CommentNode, ReplySlice, RootCommentPage } from "./core/types/commentTree";
