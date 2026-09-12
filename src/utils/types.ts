export interface Comment {
  id: string;
  parent_id?: string | null;
  content_markdown: string;
  content_html: string;
  created_at: string;
  updated_at: string;
  display_name: string;
  avatar_url?: string;
  is_author: boolean;
  user_name?: string;
  total_replies: number;
  authenticated?: string;
}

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
