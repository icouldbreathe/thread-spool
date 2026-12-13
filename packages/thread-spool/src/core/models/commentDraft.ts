import { z } from "zod";
import { commentBodyRepresentationSchema } from "./comment";
import { text } from "./fields";

/**
 * Unpersisted input for creating a new comment. Carries placement (parentId), because the
 * server needs it to place the comment in the thread, and the name for a guest comment, which
 * the server cannot derive from a session that does not exist. The server takes the author from
 * its session and ignores `guestName` when there is one.
 */
export const commentCreateDraftSchema = z.object({
  parentId: text.nullable(),
  /** The name for a guest comment. Used only when nobody is signed in. */
  guestName: text.optional(),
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
