import { z } from "zod";
import { count, text } from "./fields";

export const viewerCommentPolicySchema = z.object({
  viewerId: text.nullable(),
  canModerate: z.boolean(),
  editWindowSeconds: count,
});
export type ViewerCommentPolicy = z.output<typeof viewerCommentPolicySchema>;
