// @vitest-environment node
import { expect, expectTypeOf, it } from "vitest";
import { commentSchema, commentViewSchema } from "@/core/models/comment";
import { commentCreateDraftSchema, commentUpdateDraftSchema } from "@/core/models/commentDraft";
import { rootCommentPageSchema } from "@/core/models/commentTree";
import { viewerCommentPolicySchema } from "@/core/models/viewerPolicy";
import { rootComment } from "./fixtures/comments";

it("composes canonical model schemas without changing data or freezing collections", () => {
  expect(commentSchema.parse(rootComment.comment)).toEqual(rootComment.comment);
  expect(commentViewSchema.parse(rootComment)).toEqual(rootComment);
  const page = rootCommentPageSchema.parse({
    items: [{ kind: "comment", view: rootComment, replies: { items: [], continuation: null } }],
    page: 1,
    hasNextPage: false,
  });
  expect(Object.isFrozen(page.items)).toBe(false);
  expect(Object.isFrozen(page.items[0].replies?.items)).toBe(false);
  expect(
    viewerCommentPolicySchema.parse({ identity: null, canModerate: false, editWindowSeconds: 0 }),
  ).toEqual({ identity: null, canModerate: false, editWindowSeconds: 0 });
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
    "kind" | "id" | "parentId" | "directReplyCount" | "replies"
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

it("keeps a guest author's picture on a comment, and none a guest submits", () => {
  const author = { type: "guest", displayName: "Visitor", avatarUrl: "https://example.com/a.png" };
  expect(commentSchema.parse({ ...rootComment.comment, author }).author).toEqual(author);
  const source = { value: "A reply", mimeType: "text/markdown" };
  expect(
    commentCreateDraftSchema.parse({ parentId: null, author, body: { source } }).author,
  ).toEqual({ type: "guest", displayName: "Visitor" });
});

it("validates draft authorship and source bodies without requiring persisted fields", () => {
  const source = { value: "A reply", mimeType: "text/markdown" };
  for (const author of [{ type: "guest", displayName: "Visitor" }, { type: "authenticated" }]) {
    const draft = { parentId: "parent", author, body: { source } };
    expect(commentCreateDraftSchema.parse(draft)).toEqual(draft);
  }
  expect(commentUpdateDraftSchema.parse({ body: { source } })).toEqual({ body: { source } });
  expect(
    commentCreateDraftSchema.safeParse({
      parentId: null,
      author: { type: "guest" },
      body: { source },
    }).success,
  ).toBe(false);
  expect(
    commentCreateDraftSchema.safeParse({
      parentId: null,
      author: { type: "unknown" },
      body: { source },
    }).success,
  ).toBe(false);
  expect(
    commentUpdateDraftSchema.safeParse({ body: { source: { value: "A reply" } } }).success,
  ).toBe(false);
});
