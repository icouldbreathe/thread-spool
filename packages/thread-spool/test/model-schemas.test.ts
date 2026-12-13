// @vitest-environment node
import { makeViewer } from "./helpers/viewer";
import { expect, expectTypeOf, it } from "vitest";
import { commentSchema, commentViewSchema } from "@/core/models/comment";
import { commentCreateDraftSchema, commentUpdateDraftSchema } from "@/core/models/commentDraft";
import { rootCommentPageSchema } from "@/core/models/commentTree";
import { viewerSchema } from "@/core/models/viewer";
import { rootComment } from "./fixtures/comments";

it("composes canonical model schemas without changing data or freezing collections", () => {
  expect(commentSchema.parse(rootComment.comment)).toEqual(rootComment.comment);
  expect(commentViewSchema.parse(rootComment)).toEqual(rootComment);
  const page = rootCommentPageSchema.parse({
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
  type Page = import("@/core/models/commentTree").RootCommentPage;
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
