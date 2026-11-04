import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import type {
  Comment,
  CommentAuthor,
  CommentNode,
  ReplySlice,
  RepliesParams,
  CommentView,
  ThreadSpoolAdapter,
} from "@icouldbreathe/thread-spool";

export interface FixtureControls {
  delayMs: number;
  failNextMutation: boolean;
  failNextRead: boolean;
  signedIn: boolean;
  empty: boolean;
  omitRootCount?: boolean;
  nextReplySize?: number;
  failNextContinuation?: boolean;
  reads?: {
    operation: "roots" | "replies";
    discussionId: string;
    parentId?: string;
    continuation?: string;
    limit: number;
  }[];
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

function initialComments(discussionId: string): Comment[] {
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

  const replies: Comment[] = Array.from({ length: 45 }, (_, i) => ({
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
    timestamps: { createdAt: new Date(now + Math.floor(i / 2) * 60_000).toISOString() },
  }));

  const deeper = Array.from({ length: 5 }, (_, i) => ({
    ...structuredClone(replies[0]),
    id: `fixture-nested-${i + 1}`,
    parentId: i === 0 ? replies[0].id : `fixture-nested-${i}`,
    body: { source: { value: `Nested reply ${i + 1}`, mimeType: "text/plain" } },
  }));

  const orphan = { ...structuredClone(replies[0]), id: "fixture-orphan-1", parentId: roots[2].id };
  // Canonical update/delete identify persisted comments by ID alone.
  // Namespace secondary discussions so those writes have one unambiguous owner.
  const scopedId = (id: string) =>
    discussionId === "fixture" ? id : `${encodeURIComponent(discussionId)}:${id}`;

  return [...roots, ...replies, ...deeper, orphan].map((comment) => ({
    ...comment,
    id: scopedId(comment.id),
    parentId: comment.parentId === null ? null : scopedId(comment.parentId),
  }));
}

// Fixture-only backend. Each discussion owns detached canonical values.
export function createFixtureAdapter(controls: FixtureControls): ThreadSpoolAdapter {
  const discussions = new Map<string, Comment[]>();
  const deleted = new Map<string, Set<string>>();
  let nextId = 1;

  function data(discussionId: string) {
    let items = discussions.get(discussionId);
    if (!items) {
      items = controls.empty ? [] : initialComments(discussionId);
      discussions.set(discussionId, items);
      deleted.set(discussionId, new Set(controls.empty ? [] : [items[2].id]));
    }
    return items;
  }

  function record(entry: NonNullable<FixtureControls["reads"]>[number]) {
    (controls.reads ??= []).push(entry);
  }

  async function before(mutation = false, signal?: AbortSignal) {
    signal?.throwIfAborted();
    await new Promise<void>((resolve, reject) => {
      const abort = () => {
        clearTimeout(timer);
        reject(signal?.reason);
      };
      const timer = setTimeout(() => {
        signal?.removeEventListener("abort", abort);
        resolve();
      }, controls.delayMs);
      signal?.addEventListener("abort", abort, { once: true });
    });

    if (mutation && controls.failNextMutation) {
      controls.failNextMutation = false;
      throw new ThreadSpoolError("invalid-input", {
        userMessage: "Fixture rejected this mutation. Please try again.",
      });
    }
    if (!mutation && controls.failNextRead) {
      controls.failNextRead = false;
      throw new Error("Fixture read failed. Retry to restore comments.");
    }
  }

  function view(discussionId: string, comment: Comment): CommentView {
    return structuredClone({
      comment,
      directReplyCount: data(discussionId).filter((item) => item.parentId === comment.id).length,
    });
  }

  function node(
    discussionId: string,
    comment: Comment,
    replies: ReplySlice | null = null,
  ): CommentNode {
    const result = view(discussionId, comment);
    return deleted.get(discussionId)?.has(comment.id)
      ? {
          kind: "tombstone",
          id: comment.id,
          parentId: comment.parentId,
          directReplyCount: result.directReplyCount,
          replies,
        }
      : { kind: "comment", view: result, replies };
  }

  function ordered(discussionId: string, parentId: string | null, oldest: boolean) {
    return data(discussionId)
      .filter((item) => item.parentId === parentId)
      .sort(
        (a, b) =>
          (Date.parse(a.timestamps.createdAt) - Date.parse(b.timestamps.createdAt)) *
            (oldest ? 1 : -1) || a.id.localeCompare(b.id, "en", { numeric: true }),
      );
  }

  function slice({ discussionId, parentId, continuation, limit }: RepliesParams): ReplySlice {
    let offset = 0;

    if (continuation !== undefined) {
      try {
        const parsed: unknown = JSON.parse(continuation);
        if (
          !Array.isArray(parsed) ||
          parsed.length !== 3 ||
          parsed[0] !== discussionId ||
          parsed[1] !== parentId ||
          !Number.isInteger(parsed[2]) ||
          parsed[2] < 0
        )
          throw new Error("scope");
        offset = parsed[2];
      } catch (cause) {
        throw new ThreadSpoolError("invalid-continuation", { cause });
      }
    }

    const items = ordered(discussionId, parentId, true);
    const size = Math.min(limit, controls.nextReplySize ?? limit);
    controls.nextReplySize = undefined;
    const end = Math.min(items.length, offset + size);

    return {
      items: items.slice(offset, end).map((comment) => node(discussionId, comment)),
      continuation: end < items.length ? JSON.stringify([discussionId, parentId, end]) : null,
    };
  }

  function find(id: string) {
    for (const [discussionId, comments] of discussions) {
      const comment = comments.find((item) => item.id === id);
      if (comment) return { discussionId, comment };
    }
    throw new ThreadSpoolError("not-found");
  }

  return {
    async getViewerCommentPolicy() {
      return {
        identity: controls.signedIn ? { provider: "github", id: "alice" } : null,
        canModerate: true,
        editWindowSeconds: 3600,
      };
    },
    async getRootComments(input) {
      record({ operation: "roots", discussionId: input.discussionId, limit: input.limit });
      await before(false, input.signal);

      if (input.sortBy !== "newest" && input.sortBy !== "oldest")
        throw new ThreadSpoolError("invalid-input");

      const roots = ordered(input.discussionId, null, input.sortBy === "oldest");

      return {
        items: roots
          .slice((input.page - 1) * input.limit, input.page * input.limit)
          .map((comment) =>
            node(
              input.discussionId,
              comment,
              input.previewLimit === 0
                ? null
                : slice({
                    discussionId: input.discussionId,
                    parentId: comment.id,
                    limit: input.previewLimit,
                  }),
            ),
          ),
        page: input.page,
        ...(controls.omitRootCount ? {} : { totalRootCount: roots.length }),
        hasNextPage: input.page * input.limit < roots.length,
      };
    },
    async getReplies(input) {
      record({
        operation: "replies",
        discussionId: input.discussionId,
        parentId: input.parentId,
        continuation: input.continuation,
        limit: input.limit,
      });
      await before(false, input.signal);

      if (input.continuation && controls.failNextContinuation) {
        controls.failNextContinuation = false;
        throw new ThreadSpoolError("invalid-continuation");
      }

      return slice(input);
    },
    async create({ discussionId, draft, signal }) {
      await before(true, signal);

      const comments = data(discussionId);
      if (
        draft.parentId !== null &&
        (!comments.some((item) => item.id === draft.parentId) ||
          deleted.get(discussionId)?.has(draft.parentId))
      )
        throw new ThreadSpoolError("invalid-input");

      const comment: Comment = {
        id: `fixture-created-${nextId++}`,
        parentId: draft.parentId,
        author:
          draft.author.type === "guest"
            ? { type: "guest", displayName: draft.author.displayName }
            : alice,
        body: {
          source: structuredClone(draft.body.source),
          rendered: {
            value: `<p>${escapeHtml(draft.body.source.value)}</p>`,
            mimeType: "text/html",
          },
        },
        timestamps: { createdAt: new Date().toISOString() },
      };

      comments.push(comment);
      return view(discussionId, comment);
    },
    async update({ commentId, draft, signal }) {
      await before(true, signal);

      const { discussionId, comment } = find(commentId);
      if (deleted.get(discussionId)?.has(commentId)) throw new ThreadSpoolError("not-found");

      comment.body = {
        source: structuredClone(draft.body.source),
        rendered: { value: `<p>${escapeHtml(draft.body.source.value)}</p>`, mimeType: "text/html" },
      };
      comment.timestamps.updatedAt = new Date().toISOString();
      return view(discussionId, comment);
    },
    async delete({ commentId, signal }) {
      await before(true, signal);

      const { discussionId } = find(commentId);
      const comments = data(discussionId);
      if (comments.some((item) => item.parentId === commentId))
        deleted.get(discussionId)?.add(commentId);
      else
        discussions.set(
          discussionId,
          comments.filter((item) => item.id !== commentId),
        );
    },
  };
}
