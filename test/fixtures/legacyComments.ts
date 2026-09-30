/**
 * Legacy `/api/comments` DTO fixtures, kept separate from the domain
 * `Comment` fixtures. Only used by the `createLegacyThreadSpoolAdapter` adapter test,
 * which is the one place in the package allowed to know this shape.
 */
export const rootComment = {
  id: "root-1",
  content_markdown: "Root comment",
  content_html: "<p>Root comment</p>",
  created_at: "2026-01-01T00:00:00.000Z",
  display_name: "Root Author",
  avatar_url: "https://example.com/root.png",
  is_author: true,
  user_name: "root-author",
  total_replies: 2,
  authenticated: "github",
};

export const replyOne = {
  ...rootComment,
  id: "reply-1",
  parent_id: "root-1",
  content_markdown: "First reply",
  content_html: "<p>First reply</p>",
  display_name: "Reply One",
  total_replies: 0,
};

export const replyTwo = {
  ...replyOne,
  id: "reply-2",
  content_markdown: "Second reply",
  content_html: "<p>Second reply</p>",
  display_name: "Reply Two",
};
