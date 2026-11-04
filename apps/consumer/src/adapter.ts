import { OperationError } from "@icouldbreathe/thread-spool";
import type {
  Comment,
  CommentAuthor,
  CommentPage,
  CommentView,
  ThreadSpoolAdapter,
} from "@icouldbreathe/thread-spool";

export interface FixtureControls {
  delayMs: number;
  failNextMutation: boolean;
  failNextRead: boolean;
  signedIn: boolean;
  empty: boolean;
}

export const fixtureAvatar = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><rect width="32" height="32" rx="16" fill="#2563eb"/><text x="16" y="22" text-anchor="middle" font-family="sans-serif" font-size="20" fill="white">A</text></svg>')}`;

const alice: CommentAuthor = {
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

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function initialComments(): Comment[] {
  const now = Date.now();
  const roots: Comment[] = Array.from({ length: 24 }, (_, i) => ({
    id: `fixture-root-${i + 1}`,
    parentId: null,
    author: i === 2 ? gitlabAuthor : i % 2 ? guest : alice,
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
  const replies: Comment[] = Array.from({ length: 5 }, (_, i) => ({
    id: `fixture-reply-${i + 1}`,
    parentId: roots[0].id,
    author: i % 2 ? alice : guest,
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
    timestamps: { createdAt: new Date(now + i * 60_000).toISOString() },
  }));
  return [...roots, ...replies];
}

// Fixture-only in-memory backend, using the same page/mutation/session contracts
// as a host application, without importing any package source files.
export function createFixtureAdapter(controls: FixtureControls): ThreadSpoolAdapter {
  let comments = controls.empty ? [] : initialComments();
  let nextId = 1;

  async function before(mutation = false) {
    await new Promise((resolve) => setTimeout(resolve, controls.delayMs));
    if (mutation && controls.failNextMutation) {
      controls.failNextMutation = false;
      throw new OperationError("invalid-input", {
        userMessage: "Fixture rejected this mutation. Please try again.",
      });
    }
    if (!mutation && controls.failNextRead) {
      controls.failNextRead = false;
      throw new Error("Fixture read failed. Retry to restore comments.");
    }
  }
  function view(comment: Comment): CommentView {
    return {
      comment,
      directReplyCount: comments.filter((item) => item.parentId === comment.id).length,
    };
  }
  function page(
    parentId: string | undefined,
    number: number,
    limit: number,
    oldest: boolean,
  ): CommentPage {
    const items = comments.filter((item) => item.parentId === (parentId ?? null));
    items.sort(
      (a, b) =>
        (Date.parse(a.timestamps.createdAt) - Date.parse(b.timestamps.createdAt)) *
        (oldest ? 1 : -1),
    );
    return {
      comments: items.slice((number - 1) * limit, number * limit).map(view),
      page: number,
      totalPages: Math.max(1, Math.ceil(items.length / limit)),
    };
  }
  function find(id: string): Comment {
    const result = comments.find((item) => item.id === id);
    if (!result) throw new Error("Fixture comment no longer exists.");
    return result;
  }
  return {
    async getViewerCommentPolicy() {
      // Moderation is deliberately enabled so all form states are inspectable.
      return {
        identity: controls.signedIn ? { provider: "github", id: "alice" } : null,
        canModerate: true,
        editWindowSeconds: 3600,
      };
    },
    async list(input) {
      await before();
      return page(input.parentId, input.page, input.limit, input.sortBy === "oldest");
    },
    async listFirstRepliesBatch(input) {
      await before();
      return Object.fromEntries(input.parentIds.map((id) => [id, page(id, 1, input.limit, true)]));
    },
    async create({ draft }) {
      await before(true);
      const comment: Comment = {
        id: `fixture-created-${nextId++}`,
        parentId: draft.parentId,
        author:
          draft.author.type === "guest"
            ? { type: "guest", displayName: draft.author.displayName }
            : alice,
        body: {
          source: draft.body.source,
          rendered: {
            value: `<p>${escapeHtml(draft.body.source.value)}</p>`,
            mimeType: "text/html",
          },
        },
        timestamps: { createdAt: new Date().toISOString() },
      };
      comments.push(comment);
      return view(comment);
    },
    async update({ commentId, draft }) {
      await before(true);
      const comment = find(commentId);
      comment.body = {
        source: draft.body.source,
        rendered: { value: `<p>${escapeHtml(draft.body.source.value)}</p>`, mimeType: "text/html" },
      };
      comment.timestamps.updatedAt = new Date().toISOString();
      return view(comment);
    },
    async delete({ commentId }) {
      await before(true);
      find(commentId);
      comments = comments.filter((item) => item.id !== commentId && item.parentId !== commentId);
    },
  };
}
