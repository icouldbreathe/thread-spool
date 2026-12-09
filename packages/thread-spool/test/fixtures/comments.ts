import type { Comment, CommentView, CommentNode, ReplySlice, RootCommentPage } from "@/core/types";

export const rootCommentEntity: Comment = {
  id: "root-1",
  parentId: null,
  author: {
    type: "authenticated",
    displayName: "Root Author",
    id: "root-author",
    profiles: [
      {
        provider: "github",
        handle: "root-author",
        url: "https://github.com/root-author",
      },
    ],
    avatarUrl: "https://example.com/root.png",
  },
  body: {
    source: { value: "Root comment", mimeType: "text/markdown" },
    rendered: { value: "<p>Root comment</p>", mimeType: "text/html" },
  },
  timestamps: {
    createdAt: "2026-01-01T00:00:00.000Z",
  },
};

export const rootComment: CommentView = {
  comment: rootCommentEntity,
  directReplyCount: 2,
};

export const replyOneEntity: Comment = {
  id: "reply-1",
  parentId: "root-1",
  author: {
    type: "guest",
    displayName: "Reply One",
  },
  body: {
    source: { value: "First reply", mimeType: "text/markdown" },
    rendered: { value: "<p>First reply</p>", mimeType: "text/html" },
  },
  timestamps: {
    createdAt: "2026-01-01T00:01:00.000Z",
  },
};

export const replyOne: CommentView = {
  comment: replyOneEntity,
  directReplyCount: 0,
};

export const replyTwoEntity: Comment = {
  id: "reply-2",
  parentId: "root-1",
  author: {
    type: "guest",
    displayName: "Reply Two",
  },
  body: {
    source: { value: "Second reply", mimeType: "text/markdown" },
    rendered: { value: "<p>Second reply</p>", mimeType: "text/html" },
  },
  timestamps: {
    createdAt: "2026-01-01T00:02:00.000Z",
  },
};

export const replyTwo: CommentView = {
  comment: replyTwoEntity,
  directReplyCount: 0,
};

export function commentNode(view: CommentView, replies: ReplySlice | null = null): CommentNode {
  return { kind: "comment", view, replies };
}

export function rootResult(
  views: readonly CommentView[],
  page = 1,
  totalRootCount = views.length,
  preview: ReplySlice | null = null,
): RootCommentPage {
  return {
    items: views.map((view) => commentNode(view, preview)),
    page,
    totalRootCount,
    hasNextPage: page * 10 < totalRootCount,
  };
}
