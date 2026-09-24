import type { Comment } from "@/core/types";

export const rootComment: Comment = {
  id: "root-1",
  parentId: null,
  markdown: "Root comment",
  html: "<p>Root comment</p>",
  createdAt: "2026-01-01T00:00:00.000Z",
  displayName: "Root Author",
  avatarUrl: "https://example.com/root.png",
  isPostAuthor: true,
  username: "root-author",
  replyCount: 2,
  authProvider: "github",
};

export const replyOne: Comment = {
  ...rootComment,
  id: "reply-1",
  parentId: "root-1",
  markdown: "First reply",
  html: "<p>First reply</p>",
  displayName: "Reply One",
  replyCount: 0,
};

export const replyTwo: Comment = {
  ...replyOne,
  id: "reply-2",
  markdown: "Second reply",
  html: "<p>Second reply</p>",
  displayName: "Reply Two",
};
