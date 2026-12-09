// @vitest-environment node
import { expect, it } from "vitest";
import {
  commentViewSchema,
  commentNodeSchema,
  replySliceSchema,
  rootCommentPageSchema,
  viewerCommentPolicySchema,
} from "@/schema";
import { rootComment } from "./fixtures/comments";

it("decodes canonical views, tombstone nodes and viewer policies while stripping extra fields", () => {
  expect(commentViewSchema.parse({ ...rootComment, extra: true })).toEqual(rootComment);
  const marker = {
    kind: "tombstone",
    id: "removed",
    parentId: null,
    directReplyCount: 0,
    replies: null,
  };
  expect(commentNodeSchema.parse({ ...marker, extra: true })).toEqual(marker);
  expect(commentNodeSchema.safeParse({ ...marker, kind: "deleted" }).success).toBe(false);
  expect(replySliceSchema.parse({ items: [], continuation: null })).toEqual({
    items: [],
    continuation: null,
  });
  expect(
    viewerCommentPolicySchema.parse({
      viewerId: null,
      canModerate: false,
      editWindowSeconds: 900,
      extra: true,
    }),
  ).toEqual({ viewerId: null, canModerate: false, editWindowSeconds: 900 });
});

it("rejects malformed counts, page numbers, timestamps, identities and incomplete nodes", () => {
  expect(rootCommentPageSchema.safeParse({ items: [], page: 0, hasNextPage: false }).success).toBe(
    false,
  );
  expect(
    rootCommentPageSchema.safeParse({ items: [], page: 1, hasNextPage: false, totalRootCount: -1 })
      .success,
  ).toBe(false);
  expect(commentViewSchema.safeParse({ ...rootComment, directReplyCount: 1.5 }).success).toBe(
    false,
  );
  expect(
    commentViewSchema.safeParse({
      ...rootComment,
      comment: { ...rootComment.comment, timestamps: { createdAt: "invalid" } },
    }).success,
  ).toBe(false);
  expect(
    viewerCommentPolicySchema.safeParse({
      viewerId: "",
      canModerate: false,
      editWindowSeconds: 900,
    }).success,
  ).toBe(false);
  expect(
    commentNodeSchema.safeParse({
      kind: "tombstone",
      id: "removed",
      parentId: null,
      directReplyCount: 0,
    }).success,
  ).toBe(false);
});

it("keeps optional root totals and short reply slices valid", () => {
  expect(rootCommentPageSchema.parse({ items: [], page: 2, hasNextPage: false })).toEqual({
    items: [],
    page: 2,
    hasNextPage: false,
  });
  expect(replySliceSchema.parse({ items: [], continuation: "next" })).toEqual({
    items: [],
    continuation: "next",
  });
});

it("validates nested trees without a fixed decoding-depth policy", () => {
  function nested(directReplyCount: number): unknown {
    let node: unknown = {
      kind: "comment",
      view: { ...rootComment, directReplyCount },
      replies: null,
    };
    for (let level = 0; level < 33; level++)
      node = { kind: "comment", view: rootComment, replies: { items: [node], continuation: null } };
    return node;
  }
  const valid = nested(0);
  expect(commentNodeSchema.parse(valid)).toEqual(valid);
  expect(commentNodeSchema.safeParse(nested(-1)).success).toBe(false);
});

it("accepts an account with or without profiles and a tag, but no incomplete profile", () => {
  const withAuthor = (author: object) =>
    commentViewSchema.safeParse({
      ...rootComment,
      comment: { ...rootComment.comment, author },
    }).success;
  const account = { type: "authenticated", id: "account-7", displayName: "Ada" };
  const profile = { provider: "github", handle: "ada" };

  expect(withAuthor(account)).toBe(true);
  expect(withAuthor({ ...account, profiles: [] })).toBe(true);
  expect(withAuthor({ ...account, profiles: [profile], tag: "since 2019" })).toBe(true);
  expect(withAuthor({ ...account, profiles: [{ handle: "ada" }] })).toBe(false);
  expect(withAuthor({ ...account, profiles: [{ provider: "email" }] })).toBe(false);
  expect(withAuthor({ ...account, tag: "" })).toBe(false);
  expect(withAuthor({ ...account, id: undefined })).toBe(false);
});
