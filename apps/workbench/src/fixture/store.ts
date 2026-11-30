import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import type {
  Comment,
  CommentNode,
  CommentView,
  ReplySlice,
  RepliesParams,
  RootCommentsParams,
  CreateCommentParams,
  UpdateCommentParams,
  DeleteCommentParams,
} from "@icouldbreathe/thread-spool";
import { alice, buildComments } from "./data.ts";
import type { FixtureSeed } from "./runtime.ts";

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Offset tokens are scoped and repeatable. Concurrent writes can shift offsets;
// this in-memory backend does not promise snapshot isolation.
export function createFixtureStore(seed: FixtureSeed, now: () => number) {
  const createdAt = now();
  const discussions = new Map<string, Comment[]>();
  const deleted = new Set<string>();
  let nextId = 1;

  function data(discussionId: string) {
    let items = discussions.get(discussionId);
    if (!items) {
      items = buildComments(discussionId, seed, createdAt);
      discussions.set(discussionId, items);
      const deletedParent = items.filter((item) => item.parentId === null)[2];
      if (
        seed.deletedParent &&
        deletedParent &&
        items.some((item) => item.parentId === deletedParent.id)
      )
        deleted.add(deletedParent.id);
    }
    return items;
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
    return deleted.has(comment.id)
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

  function getReplies(
    { discussionId, parentId, continuation, limit }: RepliesParams,
    replySize = limit,
  ): ReplySlice {
    let offset = 0;
    if (continuation !== undefined) {
      try {
        const parsed: unknown = JSON.parse(continuation);
        if (
          !Array.isArray(parsed) ||
          parsed.length !== 3 ||
          parsed[0] !== discussionId ||
          parsed[1] !== parentId ||
          !Number.isSafeInteger(parsed[2]) ||
          parsed[2] < 0
        )
          throw new Error("scope");
        offset = parsed[2];
      } catch (cause) {
        throw new ThreadSpoolError("invalid-continuation", { cause });
      }
    }
    const items = ordered(discussionId, parentId, true);
    const end = Math.min(items.length, offset + Math.min(limit, replySize));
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
    getReplies,
    getRootComments(input: RootCommentsParams, includeRootTotal: boolean) {
      if (!["newest", "oldest", "most-replies"].includes(input.sortBy))
        throw new ThreadSpoolError("invalid-input");
      const roots = ordered(input.discussionId, null, input.sortBy === "oldest");
      // A stable sort, so comments with as many replies stay newest first.
      if (input.sortBy === "most-replies") {
        const replyCount = (id: string) => ordered(input.discussionId, id, true).length;
        roots.sort((a, b) => replyCount(b.id) - replyCount(a.id));
      }
      return {
        items: roots
          .slice((input.page - 1) * input.limit, input.page * input.limit)
          .map((comment) =>
            node(
              input.discussionId,
              comment,
              input.previewLimit === 0
                ? null
                : getReplies({
                    discussionId: input.discussionId,
                    parentId: comment.id,
                    limit: input.previewLimit,
                  }),
            ),
          ),
        page: input.page,
        ...(includeRootTotal ? { totalRootCount: roots.length } : {}),
        hasNextPage: input.page * input.limit < roots.length,
      };
    },
    create({ discussionId, draft }: CreateCommentParams) {
      const comments = data(discussionId);
      if (
        draft.parentId !== null &&
        (!comments.some((item) => item.id === draft.parentId) || deleted.has(draft.parentId))
      )
        throw new ThreadSpoolError("invalid-input");
      const comment: Comment = {
        id: `${encodeURIComponent(discussionId)}:fixture-created-${nextId++}`,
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
        timestamps: { createdAt: new Date(now()).toISOString() },
      };
      comments.push(comment);
      return view(discussionId, comment);
    },
    update({ commentId, draft }: UpdateCommentParams) {
      const { discussionId, comment } = find(commentId);
      if (deleted.has(commentId)) throw new ThreadSpoolError("not-found");
      comment.body = {
        source: structuredClone(draft.body.source),
        rendered: { value: `<p>${escapeHtml(draft.body.source.value)}</p>`, mimeType: "text/html" },
      };
      comment.timestamps.updatedAt = new Date(now()).toISOString();
      return view(discussionId, comment);
    },
    delete({ commentId }: DeleteCommentParams) {
      const { discussionId } = find(commentId);
      const comments = data(discussionId);
      if (comments.some((item) => item.parentId === commentId)) deleted.add(commentId);
      else
        discussions.set(
          discussionId,
          comments.filter((item) => item.id !== commentId),
        );
    },
  };
}
