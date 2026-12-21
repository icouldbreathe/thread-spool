import { z } from "zod";
import { commentBodyRepresentationSchema } from "./comment";
import { text } from "./fields";

/**
 * What the forms send for a new comment or reply. It names no author: take a signed-in author
 * from your session, and use `guestName` only when there is none.
 */
export const commentCreateDraftSchema = z.object({
  /** The comment being replied to. Null for a top-level comment. */
  parentId: text.nullable(),
  /** The name for a guest comment. Used only when nobody is signed in. */
  guestName: text.optional(),
  body: z.object({ source: commentBodyRepresentationSchema }),
});

export type CommentCreateDraft = z.output<typeof commentCreateDraftSchema>;

/** What the edit form sends: the new body only. */
export const commentUpdateDraftSchema = z.object({
  body: z.object({ source: commentBodyRepresentationSchema }),
});

export type CommentUpdateDraft = z.output<typeof commentUpdateDraftSchema>;
