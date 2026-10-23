import type { Comment } from "./comment";

export interface CommentView {
  comment: Comment;
  directReplyCount: number;
}

export interface CommentPage {
  comments: readonly CommentView[];
  page: number;
  totalPages: number;
}

export type CommentSortBy = "newest" | "oldest" | (string & {});
