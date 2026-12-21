// @vitest-environment node
import { makeViewer } from "./helpers/viewer";
import { expect, it } from "vitest";
import {
  commentViewSchema,
  commentNodeSchema,
  replySliceSchema,
  rootPageSchema,
  tombstoneSchema,
  tombstoneViewSchema,
  viewerSchema,
} from "@/schema";
import { rootComment } from "./fixtures/comments";

it("decodes canonical views, tombstone nodes and viewers while stripping extra fields", () => {
  expect(commentViewSchema.parse({ ...rootComment, extra: true })).toEqual(rootComment);

  const marker = {
    kind: "tombstone",
    view: { tombstone: { id: "removed", parentId: null }, directReplyCount: 0 },
    replies: null,
  };

  expect(commentNodeSchema.parse({ ...marker, extra: true })).toEqual(marker);
  expect(commentNodeSchema.safeParse({ ...marker, kind: "deleted" }).success).toBe(false);

  // The tombstone's identity belongs under `view.tombstone`, not on the node.
  expect(
    commentNodeSchema.safeParse({
      kind: "tombstone",
      id: "removed",
      parentId: null,
      directReplyCount: 0,
      replies: null,
    }).success,
  ).toBe(false);

  expect(replySliceSchema.parse({ items: [], continuation: null })).toEqual({
    items: [],
    continuation: null,
  });

  const viewer = makeViewer({ windowSeconds: 900 });
  expect(viewerSchema.parse({ ...viewer, extra: true })).toEqual(viewer);

  expect(viewerSchema.parse({ ...viewer, limits: undefined })).toEqual({
    ...viewer,
    limits: undefined,
  });
});

it("rejects malformed counts, timestamps, identities and incomplete nodes", () => {
  expect(
    rootPageSchema.safeParse({ items: [], hasNextPage: false, totalRootCount: -1 }).success,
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

  const viewer = makeViewer({ windowSeconds: 900 });
  expect(viewerSchema.safeParse({ ...viewer, id: "" }).success).toBe(false);

  expect(
    viewerSchema.safeParse({
      ...viewer,
      permissions: { ...viewer.permissions, canReply: undefined },
    }).success,
  ).toBe(false);

  expect(viewerSchema.safeParse({ ...viewer, limits: { editOwnWithinSeconds: -1 } }).success).toBe(
    false,
  );

  expect(
    commentNodeSchema.safeParse({
      kind: "tombstone",
      view: { tombstone: { id: "removed", parentId: null }, directReplyCount: 0 },
    }).success,
  ).toBe(false);
});

it("decodes a tombstone to its identity alone, whatever else a server sends", () => {
  expect(tombstoneSchema.parse({ ...rootComment.comment })).toEqual({
    id: rootComment.comment.id,
    parentId: rootComment.comment.parentId,
  });

  expect(
    tombstoneViewSchema.parse({ tombstone: { id: "gone", parentId: "p" }, directReplyCount: 2 }),
  ).toEqual({ tombstone: { id: "gone", parentId: "p" }, directReplyCount: 2 });
  expect(tombstoneSchema.safeParse({ id: "gone" }).success).toBe(false);
});

it("keeps optional root totals and short reply slices valid", () => {
  expect(rootPageSchema.parse({ items: [], hasNextPage: false })).toEqual({
    items: [],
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

  const account = { kind: "authenticated", id: "account-7", displayName: "Ada" };
  const profile = { provider: "github", handle: "ada" };

  expect(withAuthor(account)).toBe(true);
  expect(withAuthor({ ...account, profiles: [] })).toBe(true);
  expect(withAuthor({ ...account, profiles: [profile], tag: "since 2019" })).toBe(true);
  expect(withAuthor({ ...account, profiles: [{ handle: "ada" }] })).toBe(false);
  expect(withAuthor({ ...account, profiles: [{ provider: "email" }] })).toBe(false);
  expect(withAuthor({ ...account, tag: "" })).toBe(false);
  expect(withAuthor({ ...account, id: undefined })).toBe(false);
});
