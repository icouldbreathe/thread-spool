import type { Comment } from "./comment";

export interface BaseApiResponse {
  error?: string;
}

export interface CommentsApiResponse extends BaseApiResponse {
  comments?: Comment[];
  total_pages?: number;
}

export interface CommentApiResponse extends BaseApiResponse {
  comment?: Comment;
}
