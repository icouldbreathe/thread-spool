import type { Comment } from "./models/comment";
import type { CommentCreateDraft, CommentUpdateDraft } from "./models/commentDraft";
import type { RootCommentPage, ReplySlice } from "./models/commentTree";
import type { Viewer } from "./models/viewer";

/**
 * The order of top-level comments. Every adapter supports `newest`, latest first,
 * and `oldest`, which is exactly its reverse, ties included. Ties are broken
 * deterministically, so a comment keeps its place between reads. The library never
 * sorts comments itself: the backend alone decides the order. Any other value is
 * the host's own, which its adapter implements or rejects.
 */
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
 * What a create returns: the comment as saved. Build it from the write's own
 * response, such as an insert that returns the row, and not from a second read
 * that can fail after the comment is saved. A new comment has no replies, so no
 * reply count is returned.
 *
 * The discussion refetches its collections afterwards and the refetched comment
 * replaces this one. This one only fills the gap until then.
 */
export interface CreatedComment {
  comment: Comment;
}

/** What an update returns: the comment as saved, built as for {@link CreatedComment}. */
export interface UpdatedComment {
  comment: Comment;
}

export interface UpdateCommentParams {
  /**
   * The discussion the comment is in, for a backend that stores comments by discussion. Like
   * the comment ID it comes from the browser, so a server must check that the two match.
   */
  discussionId: string;
  commentId: string;
  draft: CommentUpdateDraft;
  signal?: AbortSignal;
}

export interface DeleteCommentParams {
  /** As for an update. */
  discussionId: string;
  commentId: string;
  signal?: AbortSignal;
}

export interface ViewerParams {
  /** The discussion the permissions are for: a person may moderate one and not another. */
  discussionId: string;
  signal?: AbortSignal;
}

export interface ThreadSpoolAdapter {
  getRootComments(params: RootCommentsParams): Promise<RootCommentPage>;
  getReplies(params: RepliesParams): Promise<ReplySlice>;
  create(params: CreateCommentParams): Promise<CreatedComment>;
  update(params: UpdateCommentParams): Promise<UpdatedComment>;
  delete(params: DeleteCommentParams): Promise<void>;
  getViewer(params: ViewerParams): Promise<Viewer>;
}
