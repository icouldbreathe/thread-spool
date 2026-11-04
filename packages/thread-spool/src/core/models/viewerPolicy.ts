import { z } from "zod";
import { count } from "./fields";
import { viewerIdentitySchema } from "./identity";

export const viewerCommentPolicySchema = z.object({
  identity: viewerIdentitySchema.nullable(),
  canModerate: z.boolean(),
  editWindowSeconds: count,
});
export type ViewerCommentPolicy = z.output<typeof viewerCommentPolicySchema>;
