import type { Comment, CommentAuthor } from "@icouldbreathe/thread-spool";
import type { FixtureSeed } from "./runtime.ts";

export const fixtureAvatar = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" rx="16" fill="#2563eb"/><text x="16" y="22" text-anchor="middle" font-family="sans-serif" font-size="20" fill="white">A</text></svg>')}`;

export const alice: CommentAuthor = {
  type: "authenticated",
  displayName: "Alice — Discussion Author With A Long Name",
  identity: { provider: "github", id: "alice", profileUrl: "https://github.com/alice" },
  avatarUrl: fixtureAvatar,
};

const guest: CommentAuthor = {
  type: "guest",
  displayName: "Guest WithAnUnbrokenNameThatMustWrapInsideANarrowDiscussionColumn",
};

const gitlabAuthor: CommentAuthor = {
  type: "authenticated",
  displayName: "morgan deVries",
  identity: { provider: "gitlab", id: "morgan.dev", profileUrl: "https://gitlab.com/morgan.dev" },
};

const longUrl = `https://example.com/${"a-long-unbroken-path-".repeat(12)}`;

const renderedProse = `<p>Readable <strong>strong text</strong>, <em>emphasis</em>, <code>inline code</code> and an <a href="https://example.com">underlined link</a>.</p><ul><li>First unordered item</li><li>Second item with <strong>emphasis</strong></li></ul><ol><li>First ordered item</li><li>Second ordered item</li></ol><blockquote><p>A quoted paragraph retains its own clear visual hierarchy.</p></blockquote><pre><code>const longLine = "${"code-scrolls-within-the-comment-".repeat(10)}";</code></pre><p><a href="${longUrl}">${longUrl}</a></p>`;

export function buildComments(discussionId: string, seed: FixtureSeed, now: number): Comment[] {
  const roots: Comment[] = Array.from({ length: seed.rootCount }, (_, i) => ({
    id: `fixture-root-${i + 1}`,
    parentId: null,
    author: !seed.mixedAuthors ? alice : i === 2 ? gitlabAuthor : i % 2 ? guest : alice,
    body: {
      source: {
        value:
          i === 0
            ? "Semantic prose demonstration"
            : `Fixture comment ${i + 1}. Test reply, edit, delete and pagination.`,
        mimeType: "text/markdown",
      },
      rendered: {
        value:
          i === 0
            ? renderedProse
            : `<p>Fixture comment ${i + 1}. Test reply, edit, delete and pagination.</p>`,
        mimeType: "text/html",
      },
    },
    timestamps: { createdAt: new Date(now - i * 60_000).toISOString() },
  }));

  const replies: Comment[] = Array.from({ length: roots.length ? seed.replyCount : 0 }, (_, i) => ({
    id: `fixture-reply-${i + 1}`,
    parentId: roots[0].id,
    author: !seed.mixedAuthors || i % 2 ? alice : guest,
    body: {
      source: {
        value: `Reply ${i + 1}: open and collapsed branches align with avatars.`,
        mimeType: "text/markdown",
      },
      rendered: {
        value: `<p>Reply ${i + 1}: open and collapsed branches align with avatars.</p>`,
        mimeType: "text/html",
      },
    },
    // In pairs a minute apart, oldest first, with the last pair posted now.
    timestamps: {
      createdAt: new Date(
        now - (Math.floor((seed.replyCount - 1) / 2) - Math.floor(i / 2)) * 60_000,
      ).toISOString(),
    },
  }));

  const deeper = Array.from({ length: replies.length ? seed.nestedDepth : 0 }, (_, i) => ({
    ...structuredClone(replies[0]),
    id: `fixture-nested-${i + 1}`,
    parentId: i === 0 ? replies[0].id : `fixture-nested-${i}`,
    body: { source: { value: `Nested reply ${i + 1}`, mimeType: "text/plain" } },
  }));

  const orphans =
    seed.deletedParent && roots[2] && replies[0]
      ? [{ ...structuredClone(replies[0]), id: "fixture-orphan-1", parentId: roots[2].id }]
      : [];
  // Canonical update/delete identify persisted comments by ID alone.
  // Namespace secondary discussions so those writes have one unambiguous owner.
  const scopedId = (id: string) =>
    discussionId === "fixture" ? id : `${encodeURIComponent(discussionId)}:${id}`;

  return [...roots, ...replies, ...deeper, ...orphans].map((comment) => ({
    ...comment,
    id: scopedId(comment.id),
    parentId: comment.parentId === null ? null : scopedId(comment.parentId),
  }));
}
