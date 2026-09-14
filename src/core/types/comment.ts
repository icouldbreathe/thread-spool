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
