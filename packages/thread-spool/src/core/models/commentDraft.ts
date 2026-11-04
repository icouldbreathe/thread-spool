import { z } from "zod";
import { commentBodyRepresentationSchema } from "./comment";
import { text } from "./fields";

export const guestDraftAuthorSchema = z.object({ type: z.literal("guest"), displayName: text });
export type GuestDraftAuthor = z.output<typeof guestDraftAuthorSchema>;

export const authenticatedDraftAuthorSchema = z.object({ type: z.literal("authenticated") });
export type AuthenticatedDraftAuthor = z.output<typeof authenticatedDraftAuthorSchema>;

export const commentDraftAuthorSchema = z.discriminatedUnion("type", [
  guestDraftAuthorSchema,
  authenticatedDraftAuthorSchema,
]);
export type CommentDraftAuthor = z.output<typeof commentDraftAuthorSchema>;

/**
 * Unpersisted input for creating a new comment. Carries placement (parentId)
 * and authorship because both are required at creation time: the server needs
 * parentId to place the comment in the thread, and a guest submission requires
 * a display name that the server cannot derive from the session.
 */
export const commentCreateDraftSchema = z.object({
  parentId: text.nullable(),
  author: commentDraftAuthorSchema,
  body: z.object({ source: commentBodyRepresentationSchema }),
});
export type CommentCreateDraft = z.output<typeof commentCreateDraftSchema>;

/**
 * Unpersisted input for updating an existing comment. Contains only the
 * revised body: the server derives ownership from the session and the comment
 * ID supplied by the adapter, making parentId and author redundant on update.
 */
export const commentUpdateDraftSchema = z.object({
  body: z.object({ source: commentBodyRepresentationSchema }),
});
export type CommentUpdateDraft = z.output<typeof commentUpdateDraftSchema>;
