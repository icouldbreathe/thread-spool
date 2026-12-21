import type { Comment } from "./models/comment";
import type { CommentCreateDraft, CommentUpdateDraft } from "./models/commentDraft";
import type { RootPage, ReplySlice } from "./models/commentTree";
import type { Viewer } from "./models/viewer";

/**
 * The order of top-level comments. `newest` is latest first, and `oldest` is its exact reverse,
 * with a stable order for ties. Reject any value that you do not support.
 */
export type CommentSortBy = "newest" | "oldest" | (string & {});

export interface RootsParams {
  discussionId: string;
  sortBy: CommentSortBy;
  /** Counted from 1. */
  page: number;
  /** How many top-level comments to return. */
  limit: number;
  /** The most direct replies to include with each one. At zero, send `replies: null`. */
  previewLimit: number;
  signal?: AbortSignal;
}

export interface RepliesParams {
  discussionId: string;
  parentId: string;
  /** The `continuation` your last slice returned, unchanged. Left out on the first read. */
  continuation?: string;
  /** The most replies to return. */
  limit: number;
  signal?: AbortSignal;
}

export interface CreateCommentParams {
  discussionId: string;
  draft: CommentCreateDraft;
  signal?: AbortSignal;
}

/** The comment as saved. Build it from the write's own response, not from a second read. */
export interface CreatedComment {
  comment: Comment;
}

/** The comment as saved, built as for {@link CreatedComment}. */
export interface UpdatedComment {
  comment: Comment;
}

export interface UpdateCommentParams {
  discussionId: string;
  commentId: string;
  draft: CommentUpdateDraft;
  signal?: AbortSignal;
}

export interface DeleteCommentParams {
  discussionId: string;
  commentId: string;
  signal?: AbortSignal;
}

export interface ViewerParams {
  discussionId: string;
  signal?: AbortSignal;
}

/**
 * Your connection to the comment backend. Throw a `ThreadSpoolError` to say what went wrong.
 * Pass each `signal` to your request, so one the page no longer needs is cancelled.
 */
export interface ThreadSpoolAdapter {
  /**
   * One page of top-level comments. A removed comment that still has replies can be sent as
   * a tombstone.
   */
  getRoots(params: RootsParams): Promise<RootPage>;
  /**
   * One comment's direct replies, oldest first. Throw `invalid-continuation` when a
   * continuation can no longer be used.
   */
  getReplies(params: RepliesParams): Promise<ReplySlice>;
  /** Posts a comment or a reply. Take the author from your own session, not from the draft. */
  create(params: CreateCommentParams): Promise<CreatedComment>;
  /**
   * Saves an edited comment. Check on the server that it is in the discussion and that the
   * person may edit it.
   */
  update(params: UpdateCommentParams): Promise<UpdatedComment>;
  /**
   * Removes a comment. Check on the server that it is in the discussion and that the person may
   * delete it.
   */
  delete(params: DeleteCommentParams): Promise<void>;
  /** Who is reading, and what they may do in the discussion. */
  getViewer(params: ViewerParams): Promise<Viewer>;
}
