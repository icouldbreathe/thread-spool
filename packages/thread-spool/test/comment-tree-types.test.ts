import { it, expect } from "vitest";
import type { CommentNode, CommentView, ReplySlice, RootCommentPage } from "@/core/types";

it("keeps unread, complete empty and tombstone values distinct in the public model", () => {
  const unread: CommentNode = {
    kind: "tombstone",
    id: "gone",
    parentId: null,
    directReplyCount: 1,
    replies: null,
  };
  const empty: ReplySlice = { items: [], continuation: null };
  const result: RootCommentPage = { items: [unread], page: 1, hasNextPage: false };

  // @ts-expect-error A tombstone is not a canonical comment view.
  const invalidView: CommentView = unread;
  // @ts-expect-error hasNextPage is mandatory.
  const invalidPage: RootCommentPage = { items: [], page: 1 };

  // @ts-expect-error The former deleted discriminant has no compatibility alias.
  const invalidNode: CommentNode = { ...unread, kind: "deleted" };

  void invalidNode;
  void invalidView;
  void invalidPage;

  expect(result.items[0].replies).toBeNull();
  expect(empty).toEqual({ items: [], continuation: null });
});
