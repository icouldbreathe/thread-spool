import { z } from "zod";
import { count, text, timestamp } from "./fields";

export const guestAuthorSchema = z.object({
  type: z.literal("guest"),
  displayName: text,
  avatarUrl: text.optional(),
});
export type GuestAuthor = z.output<typeof guestAuthorSchema>;

/** How the author signed in. Shown to readers, never used to match accounts. */
export const authorSignInSchema = z.object({
  provider: text,
  handle: text.optional(),
  profileUrl: text.optional(),
});
export type AuthorSignIn = z.output<typeof authorSignInSchema>;

export const authenticatedAuthorSchema = z.object({
  type: z.literal("authenticated"),
  /** The backend's stable, public id for the account. */
  id: text,
  displayName: text,
  avatarUrl: text.optional(),
  signIn: authorSignInSchema.optional(),
});
export type AuthenticatedAuthor = z.output<typeof authenticatedAuthorSchema>;

export const commentAuthorSchema = z.discriminatedUnion("type", [
  guestAuthorSchema,
  authenticatedAuthorSchema,
]);
export type CommentAuthor = z.output<typeof commentAuthorSchema>;

// Known MIME types remain suggestions; hosts can supply other nonempty types.
export const commentMimeTypeSchema = z.union([
  z.enum(["text/markdown", "text/html", "text/plain"]),
  text.transform((value): string & {} => value),
]);
export type CommentMimeType = z.output<typeof commentMimeTypeSchema>;

export const commentBodyRepresentationSchema = z.object({
  value: text,
  mimeType: commentMimeTypeSchema,
});
export type CommentBodyRepresentation = z.output<typeof commentBodyRepresentationSchema>;

export const commentBodySchema = z.object({
  source: commentBodyRepresentationSchema,
  rendered: commentBodyRepresentationSchema.optional(),
});
export type CommentBody = z.output<typeof commentBodySchema>;

export const commentTimestampsSchema = z.object({
  createdAt: timestamp,
  updatedAt: timestamp.optional(),
});
export type CommentTimestamps = z.output<typeof commentTimestampsSchema>;

export const commentSchema = z.object({
  id: text,
  parentId: text.nullable(),
  author: commentAuthorSchema,
  body: commentBodySchema,
  timestamps: commentTimestampsSchema,
});
export type Comment = z.output<typeof commentSchema>;

export const commentViewSchema = z.object({ comment: commentSchema, directReplyCount: count });
export type CommentView = z.output<typeof commentViewSchema>;
