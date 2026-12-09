import type { CommentCreateDraft, CommentUpdateDraft } from "./models/commentDraft";
import type { RootCommentPage, ReplySlice } from "./models/commentTree";
import type { ViewerCommentPolicy } from "./models/viewerPolicy";

export type CommentSortBy = "newest" | "oldest" | (string & {});

export interface RootCommentsParams {
  discussionId: string;
  sortBy: CommentSortBy;
  page: number;
  limit: number;
  previewLimit: number;
  signal?: AbortSignal;
}

export interface RepliesParams {
  discussionId: string;
  parentId: string;
  continuation?: string;
  limit: number;
  signal?: AbortSignal;
}

export interface CreateCommentParams {
  discussionId: string;
  draft: CommentCreateDraft;
  signal?: AbortSignal;
}

/**
 * What a write confirms. The discussion refetches its collections afterwards, so
 * the adapter need not build a full comment view for the new comment.
 */
export interface CreatedComment {
  id: string;
}

export interface UpdateCommentParams {
  commentId: string;
  draft: CommentUpdateDraft;
  signal?: AbortSignal;
}

export interface DeleteCommentParams {
  commentId: string;
  signal?: AbortSignal;
}

export interface ThreadSpoolAdapter {
  getRootComments(params: RootCommentsParams): Promise<RootCommentPage>;
  getReplies(params: RepliesParams): Promise<ReplySlice>;
  create(params: CreateCommentParams): Promise<CreatedComment>;
  update(params: UpdateCommentParams): Promise<void>;
  delete(params: DeleteCommentParams): Promise<void>;
  getViewerCommentPolicy(signal?: AbortSignal): Promise<ViewerCommentPolicy>;
}
