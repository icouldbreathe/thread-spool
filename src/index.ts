export { default as CommentSection } from "./react/CommentSection";
export type { CommentSectionProps } from "./react/CommentSection";

export {
  ThreadSpoolProvider,
  useThreadSpoolConfig,
} from "./react/client/context/ThreadSpoolContext";
export type { ThreadSpoolProviderProps } from "./react/client/context/ThreadSpoolContext";

export { useCommentApi } from "./react/client/context/CommentApiContext";
export { useThreadSpoolSession } from "./react/client/context/SessionContext";
export type { ThreadSpoolSession } from "./react/client/context/SessionContext";

export { createFetchCommentApi } from "./adapters/fetch";
export type { CreateFetchCommentApiOptions } from "./adapters/fetch";

export type {
  Comment,
  CommentApi,
  CommentListPage,
  CommentListInput,
  CommentFirstRepliesBatchInput,
  CommentCreateInput,
  CommentUpdateInput,
  CommentDeleteInput,
  ThreadSpoolConfig,
  ThreadSpoolViewer,
} from "./core/types";
