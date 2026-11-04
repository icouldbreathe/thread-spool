import { z } from "zod";
import { commentViewSchema } from "./comment";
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
    id: text,
    parentId: text.nullable(),
    directReplyCount: count,
    get replies(): z.ZodNullable<typeof replySliceSchema> {
      return replySliceSchema.nullable();
    },
  }),
]);
export type CommentNode = z.output<typeof commentNodeSchema>;

export const replySliceSchema = z.object({
  get items(): ReadonlyArraySchema<typeof commentNodeSchema> {
    return readonlyArray(commentNodeSchema);
  },
  continuation: text.nullable(),
});
export type ReplySlice = z.output<typeof replySliceSchema>;

export const rootCommentPageSchema = z.object({
  items: readonlyArray(commentNodeSchema),
  page: count.positive(),
  hasNextPage: z.boolean(),
  totalRootCount: count.optional(),
});
export type RootCommentPage = z.output<typeof rootCommentPageSchema>;
