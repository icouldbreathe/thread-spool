import { z } from "zod";
import { text } from "./fields";

export const viewerIdentitySchema = z.object({ provider: text, id: text });
export type ViewerIdentity = z.output<typeof viewerIdentitySchema>;

export const commentAuthorIdentitySchema = viewerIdentitySchema.extend({
  profileUrl: text.optional(),
});
export type CommentAuthorIdentity = z.output<typeof commentAuthorIdentitySchema>;
