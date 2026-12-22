// @vitest-environment node
import { expect, expectTypeOf, it } from "vitest";
import { commentSchema } from "@/core/models/comment";
import type { CommentNode, CommentView, ReplySlice, RootPage } from "@/core/types";
import {
  commentCreateDraftSchema,
  commentNodeSchema,
  commentUpdateDraftSchema,
  commentViewSchema,
  getCommentAffordances,
  replySliceSchema,
  rootPageSchema,
  tombstoneSchema,
  tombstoneViewSchema,
  viewerSchema,
} from "@/schema";
import { rootComment } from "../fixtures/comments";
import { makeViewer } from "../helpers/viewer";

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

it("composes canonical model schemas without changing data or freezing collections", () => {
  expect(commentSchema.parse(rootComment.comment)).toEqual(rootComment.comment);
  expect(commentViewSchema.parse(rootComment)).toEqual(rootComment);

  const page = rootPageSchema.parse({
    items: [{ kind: "comment", view: rootComment, replies: { items: [], continuation: null } }],
    hasNextPage: false,
  });

  expect(Object.isFrozen(page.items)).toBe(false);
  expect(Object.isFrozen(page.items[0].replies?.items)).toBe(false);
  expect(viewerSchema.parse(makeViewer({ windowSeconds: 0 }))).toEqual(
    makeViewer({ windowSeconds: 0 }),
  );
});

it("preserves inferred readonly collections and recursive discriminated shapes", () => {
  type Node = import("@/core/models/commentTree").CommentNode;
  type Slice = import("@/core/models/commentTree").ReplySlice;
  type Page = import("@/core/models/commentTree").RootPage;

  expectTypeOf<Slice["items"]>().toEqualTypeOf<readonly Node[]>();
  expectTypeOf<Page["items"]>().toEqualTypeOf<readonly Node[]>();
  expectTypeOf<Node["replies"]>().toEqualTypeOf<Slice | null>();
  expectTypeOf<Extract<Node, { kind: "comment" }>["view"]>().toEqualTypeOf<
    import("@/core/models/comment").CommentView
  >();
  expectTypeOf<keyof Extract<Node, { kind: "tombstone" }>>().toEqualTypeOf<
    "kind" | "view" | "replies"
  >();
  expectTypeOf<Extract<Node, { kind: "tombstone" }>["view"]>().toEqualTypeOf<
    import("@/core/models/comment").TombstoneView
  >();
});

it("exposes the existing optional-field behavior in inferred output types", () => {
  type Timestamps = import("@/core/models/comment").CommentTimestamps;

  expectTypeOf<Timestamps>().toEqualTypeOf<{ createdAt: string; updatedAt?: string | undefined }>();

  const timestamps: Timestamps = {
    createdAt: rootComment.comment.timestamps.createdAt,
    updatedAt: undefined,
  };

  expect(commentSchema.parse({ ...rootComment.comment, timestamps }).timestamps).toEqual(
    timestamps,
  );
});

it("keeps a guest author's picture on a comment", () => {
  const author = { kind: "guest", displayName: "Visitor", avatarUrl: "https://example.com/a.png" };
  expect(commentSchema.parse({ ...rootComment.comment, author }).author).toEqual(author);
});

it("validates draft names and source bodies without requiring persisted fields", () => {
  const source = { value: "A reply", mimeType: "text/markdown" };
  for (const named of [{ guestName: "Visitor" }, {}]) {
    const draft = { parentId: "parent", ...named, body: { source } };
    expect(commentCreateDraftSchema.parse(draft)).toEqual(draft);
  }

  expect(
    commentCreateDraftSchema.parse({ parentId: null, author: { kind: "guest" }, body: { source } }),
  ).toEqual({ parentId: null, body: { source } });
  expect(commentUpdateDraftSchema.parse({ body: { source } })).toEqual({ body: { source } });
  expect(
    commentCreateDraftSchema.safeParse({ parentId: null, guestName: "", body: { source } }).success,
  ).toBe(false);
  expect(
    commentUpdateDraftSchema.safeParse({ body: { source: { value: "A reply" } } }).success,
  ).toBe(false);
});

const body = { source: { value: "Text", mimeType: "text/plain" } };

it("decodes the drafts a server receives, dropping fields a client has no say in", () => {
  const draft = { parentId: null, guestName: "Visitor", body };
  expect(
    commentCreateDraftSchema.parse({
      ...draft,
      author: { kind: "authenticated", id: "someone-else" },
      createdAt: "2000-01-01T00:00:00Z",
    }),
  ).toEqual(draft);

  expect(commentUpdateDraftSchema.parse({ body, parentId: "moved" })).toEqual({ body });
  expect(commentCreateDraftSchema.safeParse({ ...draft, parentId: undefined }).success).toBe(false);

  expect(
    commentUpdateDraftSchema.safeParse({ body: { source: { value: "", mimeType: "text/plain" } } })
      .success,
  ).toBe(false);
});

it("applies the edit rule to the author's id and the creation time alone", () => {
  const comment = {
    author: { kind: "authenticated" as const, id: "ada" },
    timestamps: { createdAt: "2026-01-01T00:00:00Z" },
  };

  const viewer = makeViewer({ id: "ada", windowSeconds: 60 });
  const at = (time: string) => getCommentAffordances(comment, viewer, new Date(time));

  expect(at("2026-01-01T00:01:00Z")).toEqual({ canEdit: true, canDelete: true, canReply: true });
  expect(at("2026-01-01T00:01:01Z")).toEqual({ canEdit: false, canDelete: false, canReply: true });
});

it("keeps unread, complete empty and tombstone values distinct in the public model", () => {
  const unread: CommentNode = {
    kind: "tombstone",
    view: { tombstone: { id: "gone", parentId: null }, directReplyCount: 1 },
    replies: null,
  };

  const empty: ReplySlice = { items: [], continuation: null };
  const result: RootPage = { items: [unread], hasNextPage: false };

  // @ts-expect-error A tombstone is not a canonical comment view.
  const invalidView: CommentView = unread;
  // @ts-expect-error hasNextPage is mandatory.
  const invalidPage: RootPage = { items: [] };

  // @ts-expect-error A deleted comment is a `tombstone` node.
  const invalidNode: CommentNode = { ...unread, kind: "deleted" };

  void invalidNode;
  void invalidView;
  void invalidPage;

  expect(result.items[0].replies).toBeNull();
  expect(empty).toEqual({ items: [], continuation: null });
});
