import {
  normalizeThreadSpoolError,
  ThreadSpoolError,
  type Comment,
  type CommentNode,
  type ThreadSpoolAdapter,
} from "@icouldbreathe/thread-spool";
import type { SupabaseClient } from "@supabase/supabase-js";

/** A row of `thread_spool_comments`, as a write asks it back. */
export interface CommentRow {
  id: string;
  parent_id: string | null;
  guest_name: string;
  body: string;
  created_at: string;
}

/** A row of `thread_spool_feed`. */
export interface FeedRow extends CommentRow {
  reply_count: number;
}

const COMMENT_COLUMNS = "id, parent_id, guest_name, body, created_at";

const toComment = (row: CommentRow): Comment => ({
  id: row.id,
  parentId: row.parent_id,
  author: { kind: "guest", displayName: row.guest_name },
  // No rendered HTML: the library shows the source as text.
  body: { source: { value: row.body, mimeType: "text/plain" } },
  timestamps: { createdAt: row.created_at },
});

// Replies are read when someone opens them, so no node carries a preview.
const toNode = (row: FeedRow): CommentNode => ({
  kind: "comment",
  view: { comment: toComment(row), directReplyCount: row.reply_count },
  replies: null,
});

// A continuation is the last reply read: its time and id, which together are unique.
// It comes back from the browser, so only this exact shape ever reaches a filter.
const CURSOR =
  /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2}))\|([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

function encodeContinuation(row: CommentRow): string {
  return btoa(`${row.created_at}|${row.id}`).replaceAll("+", "-").replaceAll("/", "_");
}

function decodeContinuation(continuation: string): { createdAt: string; id: string } {
  let text = "";
  try {
    text = atob(continuation.replaceAll("-", "+").replaceAll("_", "/"));
  } catch {
    // Not base64: rejected below.
  }
  const match = CURSOR.exec(text);
  if (!match) throw new ThreadSpoolError("invalid-continuation");
  return { createdAt: match[1], id: match[2] };
}

interface Query
  extends PromiseLike<{
    data: unknown;
    count?: number | null;
    error: unknown;
    status: number;
  }> {
  retry(enabled: boolean): unknown;
  abortSignal(signal: AbortSignal): unknown;
}

/** Runs one query: cancellable, not retried here, and failing as a Thread Spool error. */
async function run<Row>(
  query: Query,
  signal?: AbortSignal,
): Promise<{ rows: Row[]; count: number | null }> {
  signal?.throwIfAborted();
  query.retry(false);
  if (signal) query.abortSignal(signal);
  const { data, count, error, status } = await query;
  signal?.throwIfAborted();
  if (error) throw normalizeThreadSpoolError(error, { status });
  return { rows: data as Row[], count: count ?? null };
}

/** Uses the caller's Supabase client. Never pass server-only credentials. */
export function createSupabaseThreadSpoolAdapter({
  client,
}: {
  client: SupabaseClient;
}): ThreadSpoolAdapter {
  return {
    async getRoots({ discussionId, sortBy, page, limit, signal }) {
      if (sortBy !== "newest" && sortBy !== "oldest") throw new ThreadSpoolError("invalid-input");
      const ascending = sortBy === "oldest";
      const from = (page - 1) * limit;
      const { rows, count } = await run<FeedRow>(
        client
          .from("thread_spool_feed")
          .select("*", { count: "exact" })
          .eq("discussion_id", discussionId)
          .is("parent_id", null)
          .order("created_at", { ascending })
          .order("id", { ascending })
          .range(from, from + limit - 1),
        signal,
      );
      return {
        items: rows.map(toNode),
        hasNextPage: count !== null && from + rows.length < count,
        ...(count !== null && { totalRootCount: count }),
      };
    },

    async getReplies({ discussionId, parentId, limit, continuation, signal }) {
      let query = client
        .from("thread_spool_feed")
        .select()
        .eq("discussion_id", discussionId)
        .eq("parent_id", parentId)
        .order("created_at")
        .order("id")
        // One row more than asked shows whether more replies follow.
        .limit(limit + 1);
      if (continuation !== undefined) {
        const { createdAt, id } = decodeContinuation(continuation);
        query = query.or(`created_at.gt.${createdAt},and(created_at.eq.${createdAt},id.gt.${id})`);
      }
      const { rows } = await run<FeedRow>(query, signal);
      const items = rows.slice(0, limit);
      const last = items.at(-1);
      return {
        items: items.map(toNode),
        continuation: rows.length > limit && last ? encodeContinuation(last) : null,
      };
    },

    async create({ discussionId, draft, signal }) {
      const guestName = draft.guestName?.trim();
      if (!guestName) throw new ThreadSpoolError("invalid-input");
      // The insert returns the saved row, so no second read can fail after it is saved.
      const { rows } = await run<CommentRow>(
        client
          .from("thread_spool_comments")
          .insert({
            discussion_id: discussionId,
            parent_id: draft.parentId,
            guest_name: guestName,
            body: draft.body.source.value,
          })
          .select(COMMENT_COLUMNS),
        signal,
      );
      const [row] = rows;
      if (!row) throw new ThreadSpoolError("unavailable");
      return { comment: toComment(row) };
    },

    // The database has no rule that allows either, so no request is sent.
    update() {
      return Promise.reject(new ThreadSpoolError("forbidden"));
    },
    delete() {
      return Promise.reject(new ThreadSpoolError("forbidden"));
    },

    // Everyone is a guest who may post and reply. Nobody changes or removes comments.
    getViewer() {
      return Promise.resolve({
        id: null,
        permissions: {
          canComment: true,
          canReply: true,
          canEditOwn: false,
          canEditAny: false,
          canDeleteOwn: false,
          canDeleteAny: false,
        },
      });
    },
  };
}
