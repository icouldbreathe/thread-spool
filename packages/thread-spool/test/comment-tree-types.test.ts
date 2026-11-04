import { it, expect } from "vitest";
import type { CommentNode, CommentView, ReplySlice, RootCommentPage } from "@/core/types";

it("keeps unread, complete empty and deleted values distinct in the public model", () => {
  const unread: CommentNode = {
    kind: "tombstone",
    id: "gone",
    parentId: null,
    directReplyCount: 1,
    replies: null,
  };
  const empty: ReplySlice = { items: [], continuation: null };
  const result: RootCommentPage = { items: [unread], page: 1, hasNextPage: false };
  // @ts-expect-error A deleted marker is not a canonical comment view.
  const invalidView: CommentView = unread;
  // @ts-expect-error hasNextPage is mandatory.
  const invalidPage: RootCommentPage = { items: [], page: 1 };
  void invalidView;
  void invalidPage;
  expect(result.items[0].replies).toBeNull();
  expect(empty).toEqual({ items: [], continuation: null });
});
