import type { Comment } from "./comment";

export interface CommentView {
  comment: Comment;
  directReplyCount: number;
}

export type CommentSortBy = "newest" | "oldest" | (string & {});
