export interface Comment {
  id: string;
  parentId: string | null;
  markdown: string;
  html: string;
  createdAt: string;
  updatedAt?: string;
  displayName: string;
  avatarUrl?: string;
  isPostAuthor: boolean;
  username?: string;
  replyCount: number;
  authProvider?: string;
}
