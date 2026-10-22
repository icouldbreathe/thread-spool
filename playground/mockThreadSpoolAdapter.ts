import { playgroundAvatar } from "./avatars";
import type {
  Comment,
  CommentAuthor,
  CommentCreateDraft,
  CommentPage,
  CommentView,
  ThreadSpoolAdapter,
  ThreadSpoolAdapterCreateInput,
  ThreadSpoolAdapterDeleteInput,
  ThreadSpoolAdapterFirstRepliesBatchInput,
  ThreadSpoolAdapterListInput,
  ThreadSpoolAdapterUpdateInput,
  ViewerCommentPolicy,
} from "../src/core/types";
import { NotFoundError } from "../src/core/errors";

export interface StoredComment extends Comment {
  discussionId: string;
}

function markdownToHtml(markdown: string): string {
  const escaped = markdown
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const html = escaped
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(
      /`(.*?)`/g,
      '<code>$1</code>'
    )
    .replace(
      /\[(.*?)\]\((https?:\/\/.*?)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
    );

  const paragraphs = html.split(/\n\n+/);
  return paragraphs
    .map(p => `<p>${p.replace(/\n/g, "<br />")}</p>`)
    .join("");
}

export function createInitialSampleComments(discussionId = "demo-post"): StoredComment[] {
  const now = Date.now();
  const minute = 60 * 1000;
  const hour = 60 * minute;

  const mkComment = (
    id: string,
    parentId: string | null,
    markdown: string,
    author: CommentAuthor,
    createdAt: string,
    updatedAt?: string
  ): StoredComment => ({
    id,
    discussionId,
    parentId,
    author,
    body: {
      source: { value: markdown, mimeType: "text/markdown" },
      rendered: { value: id === "comment-1" ? `<p>Welcome to <strong>Thread Spool</strong>! <em>Semantic prose</em> and <a href="https://example.com">links</a>.</p><ul><li>First list item</li><li>Second list item</li></ul><ol><li>Ordered item</li></ol><blockquote><p>A readable quotation.</p></blockquote><pre><code>const veryLongLine = "${"long-code-value".repeat(20)}";</code></pre><p><a href="https://example.com/${"long-path".repeat(20)}">https://example.com/${"long-path".repeat(20)}</a></p>` : markdownToHtml(markdown), mimeType: "text/html" },
    },
    timestamps: {
      createdAt,
      updatedAt,
    },
  });

  return [
    mkComment(
      "comment-1",
      null,
      "Welcome to **Thread Spool**! 🧵\n\nThis is an interactive local playground demonstrating the extracted comments library. Feel free to reply, edit, or test pagination.",
      {
        type: "authenticated",
        displayName: "Alice (Author)",
        identity: {
          provider: "github",
          id: "alice",
          profileUrl: "https://github.com/alice",
        },
        avatarUrl: playgroundAvatar("A"),
      },
      new Date(now - 3 * hour).toISOString()
    ),
    mkComment(
      "reply-1-1",
      "comment-1",
      "Threaded replies are looking great! I like the collapsing thread lines.",
      {
        type: "authenticated",
        displayName: "Bob Developer",
        identity: {
          provider: "github",
          id: "bob",
          profileUrl: "https://github.com/bob",
        },
        avatarUrl: playgroundAvatar("B"),
      },
      new Date(now - 2 * hour).toISOString()
    ),
    mkComment(
      "reply-1-2",
      "comment-1",
      "Thanks @bob! You can also click the thread line to toggle collapsing.",
      {
        type: "authenticated",
        displayName: "Alice (Author)",
        identity: {
          provider: "github",
          id: "alice",
          profileUrl: "https://github.com/alice",
        },
        avatarUrl: playgroundAvatar("A"),
      },
      new Date(now - 1 * hour).toISOString()
    ),
    mkComment(
      "comment-2",
      null,
      "Testing markdown features: *italics*, **bold**, `inline code`, and [links](https://github.com/icouldbreathe/thread-spool).",
      {
        type: "authenticated",
        displayName: "Carol",
        identity: {
          provider: "github",
          id: "carol",
          profileUrl: "https://github.com/carol",
        },
        avatarUrl: playgroundAvatar("C"),
      },
      new Date(now - 45 * minute).toISOString()
    ),
    mkComment(
      "reply-2-1",
      "comment-2",
      "Looks clean, responsive, and easy to integrate!",
      {
        type: "authenticated",
        displayName: "Dave",
        identity: {
          provider: "github",
          id: "dave",
          profileUrl: "https://github.com/dave",
        },
        avatarUrl: playgroundAvatar("D"),
      },
      new Date(now - 30 * minute).toISOString()
    ),
    mkComment(
      "comment-3",
      null,
      "Posting as an anonymous guest works seamlessly when `allowAnonymous` is enabled.",
      {
        type: "guest",
        displayName: "Guest User",
      },
      new Date(now - 20 * minute).toISOString()
    ),
    mkComment(
      "comment-4",
      null,
      "Another comment for page thresholding and checking pagination controls.",
      {
        type: "authenticated",
        displayName: "Eve",
        identity: {
          provider: "github",
          id: "eve",
          profileUrl: "https://github.com/eve",
        },
        avatarUrl: playgroundAvatar("E"),
      },
      new Date(now - 10 * minute).toISOString()
    ),
    mkComment(
      "comment-5",
      null,
      "The newest comment in the thread. Try switching sort order between Newest and Oldest!",
      {
        type: "authenticated",
        displayName: "Frank",
        identity: {
          provider: "github",
          id: "frank",
          profileUrl: "https://github.com/frank",
        },
        avatarUrl: playgroundAvatar("F"),
      },
      new Date(now - 2 * minute).toISOString()
    ),
  ];
}

export interface MockThreadSpoolAdapter extends ThreadSpoolAdapter {
  reset: () => void;
  getComments: () => StoredComment[];
}

export function createMockThreadSpoolAdapter(
  initialData: StoredComment[] = createInitialSampleComments()
): MockThreadSpoolAdapter {
  let comments: StoredComment[] = JSON.parse(JSON.stringify(initialData));

  const toView = (stored: StoredComment): CommentView => ({
    comment: {
      id: stored.id,
      parentId: stored.parentId,
      author: stored.author,
      body: stored.body,
      timestamps: stored.timestamps,
    },
    directReplyCount: comments.filter(
      c => c.parentId === stored.id && c.discussionId === stored.discussionId
    ).length,
  });

  return {
    async getViewerCommentPolicy(): Promise<ViewerCommentPolicy> {
      return {
        identity: null,
        canModerate: true,
        editWindowSeconds: 3600,
      };
    },

    async list(input: ThreadSpoolAdapterListInput): Promise<CommentPage> {
      await new Promise(resolve => setTimeout(resolve, 30));

      const discussionId = input.discussionId;
      const { parentId, sortBy, page, limit } = input;

      const matching = comments.filter(c => {
        if (c.discussionId !== discussionId) return false;
        if (parentId) {
          return c.parentId === parentId;
        }
        return !c.parentId;
      });

      matching.sort((a, b) => {
        const timeA = new Date(a.timestamps.createdAt).getTime();
        const timeB = new Date(b.timestamps.createdAt).getTime();
        return sortBy === "oldest" || (sortBy as string) === "asc"
          ? timeA - timeB
          : timeB - timeA;
      });

      const totalPages = Math.max(1, Math.ceil(matching.length / limit));
      const start = (page - 1) * limit;
      const paginated = matching.slice(start, start + limit);

      return {
        comments: paginated.map(toView),
        page,
        totalPages,
      };
    },

    async listFirstRepliesBatch(
      input: ThreadSpoolAdapterFirstRepliesBatchInput
    ): Promise<Readonly<Record<string, CommentPage>>> {
      await new Promise(resolve => setTimeout(resolve, 30));

      const discussionId = input.discussionId;
      const { parentIds, limit } = input;
      const record: Record<string, CommentPage> = {};

      for (const pId of parentIds) {
        const replies = comments.filter(
          c => c.discussionId === discussionId && c.parentId === pId
        );
        replies.sort(
          (a, b) =>
            new Date(a.timestamps.createdAt).getTime() -
            new Date(b.timestamps.createdAt).getTime()
        );
        const totalPages = Math.max(1, Math.ceil(replies.length / limit));
        const paginated = replies.slice(0, limit);

        record[pId] = {
          comments: paginated.map(toView),
          page: 1,
          totalPages,
        };
      }

      return record;
    },

    async create(input: ThreadSpoolAdapterCreateInput): Promise<CommentView> {
      await new Promise(resolve => setTimeout(resolve, 40));

      const discussionId = input.discussionId;
      const draft: CommentCreateDraft = input.draft;
      const id = `comment-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();
      const parentId = draft.parentId ?? null;
      const markdownValue = draft.body.source.value.trim();

      let author: CommentAuthor;
      if (draft.author.type === "authenticated") {
        author = {
          type: "authenticated",
          displayName: "Alice (Author)",
          identity: {
            provider: "github",
            id: "alice",
            profileUrl: "https://github.com/alice",
          },
          avatarUrl: playgroundAvatar("A"),
        };
      } else {
        const displayName = draft.author.displayName.trim();
        author = {
          type: "guest",
          displayName,
        };
      }

      const newComment: StoredComment = {
        id,
        discussionId,
        parentId,
        author,
        body: {
          source: {
            value: markdownValue,
            mimeType: draft.body.source.mimeType ?? "text/markdown",
          },
          rendered: {
            value: markdownToHtml(markdownValue),
            mimeType: "text/html",
          },
        },
        timestamps: {
          createdAt: now,
        },
      };

      comments.push(newComment);
      return toView(newComment);
    },

    async update(input: ThreadSpoolAdapterUpdateInput): Promise<CommentView> {
      await new Promise(resolve => setTimeout(resolve, 40));

      const { commentId, draft } = input;
      const comment = comments.find(c => c.id === commentId);
      if (!comment) {
        throw new NotFoundError("Comment not found");
      }

      const markdownValue = draft.body.source.value.trim();
      comment.body = {
        source: {
          value: markdownValue,
          mimeType: draft.body.source.mimeType ?? "text/markdown",
        },
        rendered: {
          value: markdownToHtml(markdownValue),
          mimeType: "text/html",
        },
      };
      comment.timestamps.updatedAt = new Date().toISOString();

      return toView(comment);
    },

    async delete(input: ThreadSpoolAdapterDeleteInput): Promise<void> {
      await new Promise(resolve => setTimeout(resolve, 40));

      const idx = comments.findIndex(c => c.id === input.commentId);
      if (idx === -1) {
        throw new NotFoundError("Comment not found");
      }

      const deleted = comments[idx];
      comments.splice(idx, 1);

      if (!deleted.parentId) {
        // Cascade delete child replies
        comments = comments.filter(c => c.parentId !== deleted.id);
      }
    },

    reset() {
      comments = JSON.parse(JSON.stringify(initialData));
    },

    getComments() {
      return [...comments];
    },
  };
}

export const mockThreadSpoolAdapter = createMockThreadSpoolAdapter;
