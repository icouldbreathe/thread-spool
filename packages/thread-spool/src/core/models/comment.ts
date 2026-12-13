import { z } from "zod";
import { count, readonlyArray, text, timestamp } from "./fields";

export const guestAuthorSchema = z.object({
  kind: z.literal("guest"),
  displayName: text,
  avatarUrl: text.optional(),
});
export type GuestAuthor = z.output<typeof guestAuthorSchema>;

/** A public account the author holds with a provider. Never used to match accounts. */
export const authorProfileSchema = z.object({
  provider: text,
  /** The public name there, never an email address. */
  handle: text,
  url: text.optional(),
});
export type AuthorProfile = z.output<typeof authorProfileSchema>;

export const authenticatedAuthorSchema = z.object({
  kind: z.literal("authenticated"),
  /** The backend's stable, public id for the account. */
  id: text,
  displayName: text,
  avatarUrl: text.optional(),
  profiles: readonlyArray(authorProfileSchema).optional(),
  /** Text the backend chooses to tell this account apart from others. */
  tag: text.optional(),
});
export type AuthenticatedAuthor = z.output<typeof authenticatedAuthorSchema>;

export const commentAuthorSchema = z.discriminatedUnion("kind", [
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

// Where a comment sits in the thread. A tombstone keeps this much of the comment it replaces.
const identity = { id: text, parentId: text.nullable() };

export const commentSchema = z.object({
  ...identity,
  author: commentAuthorSchema,
  body: commentBodySchema,
  timestamps: commentTimestampsSchema,
});
export type Comment = z.output<typeof commentSchema>;

export const commentViewSchema = z.object({ comment: commentSchema, directReplyCount: count });
export type CommentView = z.output<typeof commentViewSchema>;

/** What is left of a removed comment that still has replies: where it sat, and nothing else. */
export const tombstoneSchema = z.object({ ...identity });
export type Tombstone = z.output<typeof tombstoneSchema>;

export const tombstoneViewSchema = z.object({
  tombstone: tombstoneSchema,
  directReplyCount: count,
});
export type TombstoneView = z.output<typeof tombstoneViewSchema>;
