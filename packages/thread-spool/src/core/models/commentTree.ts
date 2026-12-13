import { z } from "zod";
import { commentViewSchema, tombstoneViewSchema } from "./comment";
import { count, text, readonlyArray, type ReadonlyArraySchema } from "./fields";

export const commentNodeSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("comment"),
    view: commentViewSchema,
    get replies(): z.ZodNullable<typeof replySliceSchema> {
      return replySliceSchema.nullable();
    },
  }),
  z.object({
    kind: z.literal("tombstone"),
    view: tombstoneViewSchema,
    get replies(): z.ZodNullable<typeof replySliceSchema> {
      return replySliceSchema.nullable();
    },
  }),
]);
export type CommentNode = z.output<typeof commentNodeSchema>;

/** The id of a node's comment or tombstone, which sit under different keys. */
export function nodeId(node: CommentNode): string {
  return node.kind === "comment" ? node.view.comment.id : node.view.tombstone.id;
}

export const replySliceSchema = z.object({
  get items(): ReadonlyArraySchema<typeof commentNodeSchema> {
    return readonlyArray(commentNodeSchema);
  },
  continuation: text.nullable(),
});
export type ReplySlice = z.output<typeof replySliceSchema>;

export const rootCommentPageSchema = z.object({
  items: readonlyArray(commentNodeSchema),
  hasNextPage: z.boolean(),
  totalRootCount: count.optional(),
});
export type RootCommentPage = z.output<typeof rootCommentPageSchema>;
