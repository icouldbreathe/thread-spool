import { expect, it } from "vitest";
import { nodeId } from "@/core/utils/commentNode";
import type { CommentNode } from "@/core/models/commentTree";
import { rootComment } from "./fixtures/comments";

const comment: CommentNode = {
  kind: "comment",
  view: { comment: rootComment.comment, directReplyCount: 4 },
  replies: null,
};

const tombstone: CommentNode = {
  kind: "tombstone",
  view: { tombstone: { id: "gone", parentId: null }, directReplyCount: 4 },
  replies: null,
};

it("reads the id and the reply count the same way from either kind of node", () => {
  expect(nodeId(comment)).toBe(rootComment.comment.id);
  expect(nodeId(tombstone)).toBe("gone");
  // No narrowing on `kind` is needed for the count.
  expect([comment, tombstone].map((node) => node.view.directReplyCount)).toEqual([4, 4]);
});
