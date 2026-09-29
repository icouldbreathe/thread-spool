import type { CommentView, CommentPage } from "./commentView";
import type { CommentCreateDraft, CommentUpdateDraft } from "./commentDraft";
import type { ViewerCommentPolicy } from "./commentPolicy";

export interface ThreadSpoolAdapterListInput {
  discussionId: string;
  parentId?: string;
  sortBy: "newest" | "oldest" | (string & {});
  page: number;
  limit: number;
  signal?: AbortSignal;
}

export interface ThreadSpoolAdapterFirstRepliesBatchInput {
  discussionId: string;
  parentIds: readonly string[];
  limit: number;
  signal?: AbortSignal;
}

export interface ThreadSpoolAdapterCreateInput {
  discussionId: string;
  draft: CommentCreateDraft;
  signal?: AbortSignal;
}

export interface ThreadSpoolAdapterUpdateInput {
  commentId: string;
  draft: CommentUpdateDraft;
  signal?: AbortSignal;
}

export interface ThreadSpoolAdapterDeleteInput {
  commentId: string;
  signal?: AbortSignal;
}

export interface ThreadSpoolAdapter {
  getViewerCommentPolicy(signal?: AbortSignal): Promise<ViewerCommentPolicy>;
  list(input: ThreadSpoolAdapterListInput): Promise<CommentPage>;
  listFirstRepliesBatch(
    input: ThreadSpoolAdapterFirstRepliesBatchInput
  ): Promise<Readonly<Record<string, CommentPage>>>;
  create(input: ThreadSpoolAdapterCreateInput): Promise<CommentView>;
  update(input: ThreadSpoolAdapterUpdateInput): Promise<CommentView>;
  delete(input: ThreadSpoolAdapterDeleteInput): Promise<void>;
}

