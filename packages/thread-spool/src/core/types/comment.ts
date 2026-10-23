export type CommentMimeType = "text/markdown" | "text/html" | "text/plain" | (string & {});

export interface CommentAuthorIdentity {
  provider: string;
  id: string;
  profileUrl?: string;
}

export interface GuestAuthor {
  type: "guest";
  displayName: string;
}

export interface AuthenticatedAuthor {
  type: "authenticated";
  displayName: string;
  identity: CommentAuthorIdentity;
  avatarUrl?: string;
}

export type CommentAuthor = GuestAuthor | AuthenticatedAuthor;

export interface CommentBodyRepresentation {
  value: string;
  mimeType: CommentMimeType;
}

export interface CommentBody {
  source: CommentBodyRepresentation;
  rendered?: CommentBodyRepresentation;
}

export interface CommentTimestamps {
  createdAt: string;
  updatedAt?: string;
}

export interface Comment {
  id: string;
  parentId: string | null;
  author: CommentAuthor;
  body: CommentBody;
  timestamps: CommentTimestamps;
}
