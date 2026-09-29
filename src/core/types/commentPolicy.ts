export interface IdentityProvider {
  provider: string;
  id: string;
}

export interface ViewerCommentPolicy {
  identity: IdentityProvider | null;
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
