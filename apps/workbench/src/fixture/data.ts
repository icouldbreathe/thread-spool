import type { Comment, CommentAuthor } from "@icouldbreathe/thread-spool";
import type { FixtureSeed, FixtureViewer } from "./runtime.ts";

/**
 * An example drawing from DiceBear (dicebear.com), so that it cannot be mistaken for
 * the library's own initial, which shows instead without network access.
 */
export const fixtureAvatar =
  "https://api.dicebear.com/9.x/lorelei/svg?seed=Alice&backgroundColor=ffd5dc";

/** The discussion owner, github alice, a signed-in viewer without moderation rights. Every dataset names her. */
export const alice: Extract<CommentAuthor, { kind: "authenticated" }> = {
  kind: "authenticated",
  id: "alice",
  displayName: "Alice Marlowe",
  profiles: [{ provider: "github", handle: "alice", url: "https://github.com/alice" }],
  avatarUrl: fixtureAvatar,
};

/**
 * The moderator, github morgan: a signed-in viewer who may edit and delete any comment.
 * She has written no comment in any dataset.
 */
export const morgan: Extract<CommentAuthor, { kind: "authenticated" }> = {
  kind: "authenticated",
  id: "morgan",
  displayName: "Morgan Ellis",
  profiles: [{ provider: "github", handle: "morgan", url: "https://github.com/morgan" }],
  avatarUrl: "https://api.dicebear.com/9.x/lorelei/svg?seed=Morgan&backgroundColor=c0aede",
};

/**
 * Who a viewer's comment is by: the backend takes it from the session, so a signed-in viewer
 * posts as themselves and a guest as the name the draft gives. Null when a guest gave none.
 */
export function fixtureAuthor(viewer: FixtureViewer, guestName: string | undefined) {
  if (viewer === "alice") return alice;
  if (viewer === "morgan") return morgan;
  return guestName ? ({ kind: "guest", displayName: guestName } as const) : null;
}

/** The host's session user for a fixture viewer: who is signed in, or no one for a guest. */
export function fixtureUser(viewer: FixtureViewer) {
  if (viewer === "guest") return null;
  const person = viewer === "morgan" ? morgan : alice;
  return { displayName: person.displayName, avatarUrl: person.avatarUrl };
}

export const guest: CommentAuthor = {
  kind: "guest",
  displayName: "Guest WithAnUnbrokenNameThatMustWrapInsideANarrowDiscussionColumn",
};

export const gitlabAuthor: CommentAuthor = {
  kind: "authenticated",
  id: "morgan.dev",
  displayName: "morgan deVries",
  profiles: [{ provider: "gitlab", handle: "morgan.dev", url: "https://gitlab.com/morgan.dev" }],
};

export const longUrl = `https://example.com/${"a-long-unbroken-path-".repeat(12)}`;

const renderedProse = `<p>Readable <strong>strong text</strong>, <em>emphasis</em>, <code>inline code</code> and an <a href="https://example.com">underlined link</a>.</p><ul><li>First unordered item</li><li>Second item with <strong>emphasis</strong></li></ul><ol><li>First ordered item</li><li>Second ordered item</li></ol><blockquote><p>A quoted paragraph retains its own clear visual hierarchy.</p></blockquote><pre><code>const longLine = "${"code-scrolls-within-the-comment-".repeat(10)}";</code></pre><p><a href="${longUrl}">${longUrl}</a></p>`;

// Canonical update/delete identify persisted comments by ID alone.
// Namespace secondary discussions so those writes have one unambiguous owner.
export const scopedId = (discussionId: string, id: string) =>
  discussionId === "fixture" ? id : `${encodeURIComponent(discussionId)}:${id}`;

export function buildComments(discussionId: string, seed: FixtureSeed, now: number): Comment[] {
  const showProse = (i: number) => i === 0 && !seed.plainRoot;
  const roots: Comment[] = Array.from({ length: seed.rootCount }, (_, i) => ({
    id: `fixture-root-${i + 1}`,
    parentId: null,
    author: !seed.mixedAuthors ? alice : i === 2 ? gitlabAuthor : i % 2 ? guest : alice,
    body: {
      source: {
        value: showProse(i)
          ? "Semantic prose demonstration"
          : `Fixture comment ${i + 1}. Test reply, edit, delete and pagination.`,
        mimeType: "text/markdown",
      },
      rendered: {
        value: showProse(i)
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
  return [...roots, ...replies, ...deeper, ...orphans].map((comment) => ({
    ...comment,
    id: scopedId(discussionId, comment.id),
    parentId: comment.parentId === null ? null : scopedId(discussionId, comment.parentId),
  }));
}
