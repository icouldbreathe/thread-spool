import type { CommentBodyRepresentation } from "./comment";

export interface GuestDraftAuthor {
  type: "guest";
  displayName: string;
}

export interface AuthenticatedDraftAuthor {
  type: "authenticated";
}

export type CommentDraftAuthor = GuestDraftAuthor | AuthenticatedDraftAuthor;

/**
 * Unpersisted input for creating a new comment. Carries placement (parentId)
 * and authorship because both are required at creation time: the server needs
 * parentId to place the comment in the thread, and a guest submission requires
 * a display name that the server cannot derive from the session.
 */
export interface CommentCreateDraft {
  parentId: string | null;
  author: CommentDraftAuthor;
  body: {
    source: CommentBodyRepresentation;
  };
}

/**
 * Unpersisted input for updating an existing comment. Contains only the
 * revised body: the server derives ownership from the session and the comment
 * ID supplied by the adapter, making parentId and author redundant on update.
 */
export interface CommentUpdateDraft {
  body: {
    source: CommentBodyRepresentation;
  };
}
