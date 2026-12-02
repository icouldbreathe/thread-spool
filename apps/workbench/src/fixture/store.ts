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
import { alice, buildComments, scopedId } from "./data.ts";
import { buildTree } from "./datasets/build.ts";
import { edgeCaseThreads } from "./datasets/edgeCases.ts";
import { owner } from "./datasets/people.ts";
import { realisticThreads } from "./datasets/realistic.ts";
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

  // What the viewer posts as: the discussion owner, by the name the dataset gives her.
  const viewerAuthor = seed.dataset === "generated" ? alice : owner;

  function build(discussionId: string): Comment[] {
    if (seed.dataset === "generated") {
      const items = buildComments(discussionId, seed, createdAt);
      const deletedParent = items.filter((item) => item.parentId === null)[2];
      if (
        seed.deletedParent &&
        deletedParent &&
        items.some((item) => item.parentId === deletedParent.id)
      )
        deleted.add(deletedParent.id);
      return items;
    }
    // Hand-written data says which comments are deleted itself.
    const threads = seed.dataset === "edgeCases" ? edgeCaseThreads : realisticThreads;
    const prefix = seed.dataset === "edgeCases" ? "edge" : "realistic";
    const only = seed.thread;
    if (only !== undefined && !(seed.dataset === "realistic" && Object.hasOwn(threads, only)))
      throw new Error(`Unknown thread "${only}" in the ${seed.dataset} dataset`);
    const built = buildTree(
      prefix,
      only === undefined ? threads : { [only]: threads[only] },
      createdAt,
    );
    for (const id of built.deleted) deleted.add(scopedId(discussionId, id));
    return built.comments.map((comment) => ({
      ...comment,
      id: scopedId(discussionId, comment.id),
      parentId: comment.parentId === null ? null : scopedId(discussionId, comment.parentId),
    }));
  }

  function data(discussionId: string) {
    let items = discussions.get(discussionId);
    if (!items) {
      items = build(discussionId);
      discussions.set(discussionId, items);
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

  function getReplies({ discussionId, parentId, continuation, limit }: RepliesParams): ReplySlice {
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
    const end = Math.min(items.length, offset + limit);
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
            : viewerAuthor,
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
