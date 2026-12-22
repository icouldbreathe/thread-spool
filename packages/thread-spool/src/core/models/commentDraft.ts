import { z } from "zod";
import { commentBodyRepresentationSchema } from "./comment";
import { text } from "./fields";

/**
 * What the forms send for a new comment or reply. It names no author: take a signed-in author
 * from your session, and use `guestName` only when there is none.
 */
export const commentCreateDraftSchema = z.object({
  parentId: text.nullable(),
  guestName: text.optional(),
  body: z.object({ source: commentBodyRepresentationSchema }),
});

export type CommentCreateDraft = z.output<typeof commentCreateDraftSchema>;

export const commentUpdateDraftSchema = z.object({
  body: z.object({ source: commentBodyRepresentationSchema }),
});

export type CommentUpdateDraft = z.output<typeof commentUpdateDraftSchema>;
