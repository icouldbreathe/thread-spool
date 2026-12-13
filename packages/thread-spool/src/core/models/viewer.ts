import { z } from "zod";
import { count, text } from "./fields";

/**
 * Who this person is to the comment backend and what they may do in one discussion.
 * The backend decides; the interface only offers what is allowed. See ADR-0027.
 */
export const viewerSchema = z.object({
  /** The account `id` the backend puts on this person's comments; null when not signed in. */
  id: text.nullable(),
  permissions: z.object({
    /** Start a root comment. */
    canComment: z.boolean(),
    canReply: z.boolean(),
    canEditOwn: z.boolean(),
    canEditAny: z.boolean(),
    canDeleteOwn: z.boolean(),
    canDeleteAny: z.boolean(),
  }),
  /** Time limits on the own permissions, in seconds after posting. Omitted means no limit. */
  limits: z
    .object({
      editOwnWithinSeconds: count.optional(),
      deleteOwnWithinSeconds: count.optional(),
    })
    .optional(),
});
export type Viewer = z.output<typeof viewerSchema>;
