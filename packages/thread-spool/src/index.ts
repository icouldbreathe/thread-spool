// The components live in `client.ts`. The build keeps that import, so that the errors stay
// callable from server code.
export {
  ThreadSpool,
  ThreadSpoolProvider,
  useThreadSpoolConfig,
  useThreadSpoolAdapter,
  ThreadSpoolAdapterProvider,
  useThreadSpoolSession,
} from "./client.js";
export type { ThreadSpoolProps, ThreadSpoolProviderProps } from "./client.js";

export type {
  Comment,
  CommentAuthor,
  CommentBody,
  CommentTimestamps,
  CommentView,
  Tombstone,
  TombstoneView,
  CommentSortBy,
  CommentCreateDraft,
  CommentUpdateDraft,
  Viewer,
  ThreadSpoolAdapter,
  RootsParams,
  RepliesParams,
  CreateCommentParams,
  CreatedComment,
  UpdatedComment,
  UpdateCommentParams,
  DeleteCommentParams,
  ViewerParams,
  ThreadSpoolConfig,
  CommentSortOption,
  FormHelp,
  FormHelpFormat,
  FormHelpFormatting,
  FormHelpInformation,
  IdentityProviderDetails,
  ShownProfiles,
  ThreadSpoolUser,
  ThreadSpoolSession,
} from "./core/types";

export type {
  CommentContentProps,
  SignInPromptProps,
  ThreadSpoolClassNames,
  ThreadSpoolComponents,
} from "./react/ui/types";

export { ThreadSpoolError, isThreadSpoolErrorCode } from "./core/errors";
export type { ThreadSpoolErrorCode, ThreadSpoolErrorOptions } from "./core/errors";

export type { CommentNode, ReplySlice, RootPage } from "./core/models/commentTree";

export { normalizeThreadSpoolError } from "./transport/httpErrors";
export type { NormalizeThreadSpoolErrorOptions } from "./transport/httpErrors";
