import type { Comment, CommentAuthor } from "@icouldbreathe/thread-spool";

export const aliceAuthor: Extract<CommentAuthor, { type: "authenticated" }> = {
  type: "authenticated",
  displayName: "Alice — Discussion Author With A Long Name",
  identity: { provider: "github", id: "alice", profileUrl: "https://github.com/alice" },
};

export const gitlabAuthor: CommentAuthor = {
  type: "authenticated",
  displayName: "morgan deVries",
  identity: { provider: "gitlab", id: "morgan.dev", profileUrl: "https://gitlab.com/morgan.dev" },
};

export const guestAuthor: CommentAuthor = {
  type: "guest",
  displayName: "Guest WithAnUnbrokenNameThatMustWrapInsideANarrowColumn",
};

export const baseComment: Comment = {
  id: "component-comment",
  parentId: null,
  author: aliceAuthor,
  body: {
    source: { value: "A comment supplied by the adapter.", mimeType: "text/markdown" },
  },
  timestamps: { createdAt: "2026-01-01T00:00:00.000Z" },
};
