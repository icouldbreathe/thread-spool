import {
  normalizeThreadSpoolError,
  ThreadSpoolError,
  type Comment,
  type CommentNode,
  type ThreadSpoolAdapter,
} from "@icouldbreathe/thread-spool";
import type { SupabaseClient } from "@supabase/supabase-js";

/** The columns the adapter reads from `thread_spool_comments`. */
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

// What `run` needs from a supabase-js query, so this file does not depend on the
// library's builder types.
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

/**
 * Every read and write goes through here, so they behave alike: the query can be
 * cancelled, is sent once (supabase-js's own retry is switched off), and fails as a
 * Thread Spool error.
 */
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
      const offset = (page - 1) * limit;
      const { rows, count } = await run<FeedRow>(
        client
          .from("thread_spool_feed")
          .select("*", { count: "exact" })
          .eq("discussion_id", discussionId)
          .is("parent_id", null)
          .order("created_at", { ascending })
          .order("id", { ascending })
          .range(offset, offset + limit - 1),
        signal,
      );
      return {
        items: rows.map(toNode),
        hasNextPage: count !== null && offset + rows.length < count,
        ...(count !== null && { totalRootCount: count }),
      };
    },

    async getReplies({ discussionId, parentId, limit, continuation, signal }) {
      // The continuation is how many replies have been read, so the next read starts there.
      // Replies are oldest first and cannot be removed through the API, so the ones
      // already read stay where they are.
      const offset = continuation === undefined ? 0 : Number(continuation);
      const { rows } = await run<FeedRow>(
        client
          .from("thread_spool_feed")
          .select()
          .eq("discussion_id", discussionId)
          .eq("parent_id", parentId)
          .order("created_at")
          .order("id")
          // One row more than asked shows whether more replies follow.
          .range(offset, offset + limit),
        signal,
      );
      return {
        items: rows.slice(0, limit).map(toNode),
        continuation: rows.length > limit ? String(offset + limit) : null,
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
          .select("id, parent_id, guest_name, body, created_at"),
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
