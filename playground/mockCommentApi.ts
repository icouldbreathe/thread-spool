import type {
  Comment,
  CommentApi,
  CommentListPage,
  CommentListInput,
  CommentFirstRepliesBatchInput,
  CommentCreateInput,
  CommentUpdateInput,
  CommentDeleteInput,
} from "../src/core/types";
import { NotFoundError } from "../src/core/errors";

export interface StoredComment extends Comment {
  postId: string;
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
      "<code class=\"rounded bg-neutral-200 px-1 py-0.5 text-xs font-mono dark:bg-neutral-800\">$1</code>"
    )
    .replace(
      /\[(.*?)\]\((https?:\/\/.*?)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer" class="underline text-accent hover:opacity-80">$1</a>'
    );

  const paragraphs = html.split(/\n\n+/);
  return paragraphs
    .map(p => `<p class="my-1">${p.replace(/\n/g, "<br />")}</p>`)
    .join("");
}

export function createInitialSampleComments(postId = "demo-post"): StoredComment[] {
  const now = Date.now();
  const minute = 60 * 1000;
  const hour = 60 * minute;

  return [
    {
      id: "comment-1",
      postId,
      parentId: null,
      markdown:
        "Welcome to **Thread Spool**! 🧵\n\nThis is an interactive local playground demonstrating the extracted comments library. Feel free to reply, edit, or test pagination.",
      html: markdownToHtml(
        "Welcome to **Thread Spool**! 🧵\n\nThis is an interactive local playground demonstrating the extracted comments library. Feel free to reply, edit, or test pagination."
      ),
      createdAt: new Date(now - 3 * hour).toISOString(),
      displayName: "Alice (Author)",
      username: "alice",
      avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=Alice",
      isPostAuthor: true,
      replyCount: 2,
      authProvider: "github",
    },
    {
      id: "reply-1-1",
      postId,
      parentId: "comment-1",
      markdown:
        "Threaded replies are looking great! I like the collapsing thread lines.",
      html: markdownToHtml(
        "Threaded replies are looking great! I like the collapsing thread lines."
      ),
      createdAt: new Date(now - 2 * hour).toISOString(),
      displayName: "Bob Developer",
      username: "bob",
      avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=Bob",
      isPostAuthor: false,
      replyCount: 0,
      authProvider: "github",
    },
    {
      id: "reply-1-2",
      postId,
      parentId: "comment-1",
      markdown:
        "Thanks @bob! You can also click the thread line to toggle collapsing.",
      html: markdownToHtml(
        "Thanks @bob! You can also click the thread line to toggle collapsing."
      ),
      createdAt: new Date(now - 1 * hour).toISOString(),
      displayName: "Alice (Author)",
      username: "alice",
      avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=Alice",
      isPostAuthor: true,
      replyCount: 0,
      authProvider: "github",
    },
    {
      id: "comment-2",
      postId,
      parentId: null,
      markdown:
        "Testing markdown features: *italics*, **bold**, `inline code`, and [links](https://github.com/icouldbreathe/thread-spool).",
      html: markdownToHtml(
        "Testing markdown features: *italics*, **bold**, `inline code`, and [links](https://github.com/icouldbreathe/thread-spool)."
      ),
      createdAt: new Date(now - 45 * minute).toISOString(),
      displayName: "Carol",
      username: "carol",
      avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=Carol",
      isPostAuthor: false,
      replyCount: 1,
      authProvider: "github",
    },
    {
      id: "reply-2-1",
      postId,
      parentId: "comment-2",
      markdown: "Looks clean, responsive, and easy to integrate!",
      html: markdownToHtml("Looks clean, responsive, and easy to integrate!"),
      createdAt: new Date(now - 30 * minute).toISOString(),
      displayName: "Dave",
      username: "dave",
      avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=Dave",
      isPostAuthor: false,
      replyCount: 0,
      authProvider: "github",
    },
    {
      id: "comment-3",
      postId,
      parentId: null,
      markdown:
        "Posting as an anonymous guest works seamlessly when `allowAnonymous` is enabled.",
      html: markdownToHtml(
        "Posting as an anonymous guest works seamlessly when `allowAnonymous` is enabled."
      ),
      createdAt: new Date(now - 20 * minute).toISOString(),
      displayName: "Guest User",
      username: "anonymous",
      isPostAuthor: false,
      replyCount: 0,
      authProvider: "anonymous",
    },
    {
      id: "comment-4",
      postId,
      parentId: null,
      markdown:
        "Another comment for page thresholding and checking pagination controls.",
      html: markdownToHtml(
        "Another comment for page thresholding and checking pagination controls."
      ),
      createdAt: new Date(now - 10 * minute).toISOString(),
      displayName: "Eve",
      username: "eve",
      avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=Eve",
      isPostAuthor: false,
      replyCount: 0,
      authProvider: "github",
    },
    {
      id: "comment-5",
      postId,
      parentId: null,
      markdown:
        "The newest comment in the thread. Try switching sort order between Newest and Oldest!",
      html: markdownToHtml(
        "The newest comment in the thread. Try switching sort order between Newest and Oldest!"
      ),
      createdAt: new Date(now - 2 * minute).toISOString(),
      displayName: "Frank",
      username: "frank",
      avatarUrl: "https://api.dicebear.com/7.x/bottts/svg?seed=Frank",
      isPostAuthor: false,
      replyCount: 0,
      authProvider: "github",
    },
  ];
}

export interface MockCommentApi extends CommentApi {
  reset: () => void;
  getComments: () => StoredComment[];
}

export function createMockCommentApi(
  initialData: StoredComment[] = createInitialSampleComments()
): MockCommentApi {
  let comments: StoredComment[] = JSON.parse(JSON.stringify(initialData));

  const stripInternal = (comment: StoredComment): Comment => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { postId: _ignored, ...rest } = comment;
    return rest;
  };

  return {
    async list(input: CommentListInput): Promise<CommentListPage> {
      // Simulate quick network latency
      await new Promise(resolve => setTimeout(resolve, 30));

      const { postId, parentId, sortOrder, page, limit } = input;

      const matching = comments.filter(c => {
        if (c.postId !== postId) return false;
        if (parentId) {
          return c.parentId === parentId;
        }
        return !c.parentId;
      });

      matching.sort((a, b) => {
        const timeA = new Date(a.createdAt).getTime();
        const timeB = new Date(b.createdAt).getTime();
        return sortOrder === "asc" ? timeA - timeB : timeB - timeA;
      });

      const totalPages = Math.max(1, Math.ceil(matching.length / limit));
      const start = (page - 1) * limit;
      const paginated = matching.slice(start, start + limit);

      return {
        comments: paginated.map(stripInternal),
        totalPages,
      };
    },

    async listFirstRepliesBatch(
      input: CommentFirstRepliesBatchInput
    ): Promise<Readonly<Record<string, CommentListPage>>> {
      await new Promise(resolve => setTimeout(resolve, 30));

      const { postId, parentIds, limit } = input;
      const record: Record<string, CommentListPage> = {};

      for (const pId of parentIds) {
        const replies = comments.filter(
          c => c.postId === postId && c.parentId === pId
        );
        replies.sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        );
        const totalPages = Math.max(1, Math.ceil(replies.length / limit));
        const paginated = replies.slice(0, limit);

        record[pId] = {
          comments: paginated.map(stripInternal),
          totalPages,
        };
      }

      return record;
    },

    async create(input: CommentCreateInput): Promise<Comment> {
      await new Promise(resolve => setTimeout(resolve, 40));

      const id = `comment-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();
      const parentId = input.parentId ?? null;

      if (parentId) {
        const parent = comments.find(c => c.id === parentId);
        if (parent) {
          parent.replyCount = (parent.replyCount || 0) + 1;
        }
      }

      const isPostAuthor = input.displayName.toLowerCase().includes("alice");
      const username = input.displayName.toLowerCase().replace(/\s+/g, "-");

      const newComment: StoredComment = {
        id,
        postId: input.postId,
        parentId,
        markdown: input.markdown,
        html: markdownToHtml(input.markdown),
        createdAt: now,
        displayName: input.displayName,
        username,
        avatarUrl: `https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(
          input.displayName
        )}`,
        isPostAuthor,
        replyCount: 0,
        authProvider: "github",
      };

      comments.push(newComment);
      return stripInternal(newComment);
    },

    async update(input: CommentUpdateInput): Promise<Comment> {
      await new Promise(resolve => setTimeout(resolve, 40));

      const comment = comments.find(c => c.id === input.commentId);
      if (!comment) {
        throw new NotFoundError("Comment not found");
      }

      comment.markdown = input.markdown;
      comment.html = markdownToHtml(input.markdown);
      comment.updatedAt = new Date().toISOString();

      return stripInternal(comment);
    },

    async delete(input: CommentDeleteInput): Promise<void> {
      await new Promise(resolve => setTimeout(resolve, 40));

      const idx = comments.findIndex(c => c.id === input.commentId);
      if (idx === -1) {
        throw new NotFoundError("Comment not found");
      }

      const deleted = comments[idx];
      comments.splice(idx, 1);

      if (deleted.parentId) {
        const parent = comments.find(c => c.id === deleted.parentId);
        if (parent && parent.replyCount > 0) {
          parent.replyCount -= 1;
        }
      } else {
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
