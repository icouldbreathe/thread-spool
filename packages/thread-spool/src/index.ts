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

export { prefetchThreadSpoolQueries } from "./react/client/ssr/prefetchThreadSpool";
export type { ThreadSpoolSSRProps } from "./react/client/ssr/prefetchThreadSpool";

export {
  createLegacyThreadSpoolAdapter,
} from "./adapters/fetch";
export type {
  CreateLegacyThreadSpoolAdapterOptions,
} from "./adapters/fetch";

export type {
  Comment,
  CommentAuthor,
  CommentBody,
  CommentTimestamps,
  CommentView,
  CommentPage,
  CommentSortBy,
  CommentCreateDraft,
  CommentUpdateDraft,
  ViewerCommentPolicy,
  DiscussionAuthorIdentity,
  ThreadSpoolAdapter,
  ThreadSpoolAdapterListInput,
  ThreadSpoolAdapterFirstRepliesBatchInput,
  ThreadSpoolAdapterCreateInput,
  ThreadSpoolAdapterUpdateInput,
  ThreadSpoolAdapterDeleteInput,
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
