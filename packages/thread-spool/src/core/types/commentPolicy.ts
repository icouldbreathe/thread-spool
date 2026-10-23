export interface ViewerIdentity {
  provider: string;
  id: string;
}

export interface ViewerCommentPolicy {
  identity: ViewerIdentity | null;
  canModerate: boolean;
  editWindowSeconds: number;
}

export interface CommentAffordances {
  canEdit: boolean;
  canDelete: boolean;
}

export interface DiscussionAuthorIdentity {
  provider: string;
  id: string;
}
