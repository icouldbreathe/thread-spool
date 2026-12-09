import type { ThreadSpoolAdapter } from "@icouldbreathe/thread-spool";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  commentViewSchema,
  replySliceSchema,
  rootCommentPageSchema,
  viewerCommentPolicySchema,
} from "@icouldbreathe/thread-spool/schema";
import { createTransport } from "./transport.ts";

export interface SupabaseThreadSpoolAdapterOptions {
  client: SupabaseClient;
}

/** Uses the caller's Supabase client/session. Never pass server-only credentials. */
export function createSupabaseThreadSpoolAdapter({
  client,
}: SupabaseThreadSpoolAdapterOptions): ThreadSpoolAdapter {
  const { rpc, write } = createTransport(client);

  return {
    async getRootComments({ discussionId, sortBy, page, limit, previewLimit, signal }) {
      return rootCommentPageSchema.parse(
        await rpc(
          "thread_spool_roots",
          {
            p_discussion_id: discussionId,
            p_sort_by: sortBy,
            p_page: page,
            p_limit: limit,
            p_preview_limit: previewLimit,
          },
          signal,
        ),
      );
    },
    async getReplies({ discussionId, parentId, limit, continuation, signal }) {
      return replySliceSchema.parse(
        await rpc(
          "thread_spool_replies",
          {
            p_discussion_id: discussionId,
            p_parent_id: parentId,
            p_limit: limit,
            p_continuation: continuation ?? null,
          },
          signal,
        ),
      );
    },
    async create({ discussionId, draft, signal }) {
      const created = commentViewSchema.parse(
        await write("create", { discussionId, draft }, signal),
      );
      return { id: created.comment.id };
    },
    async update({ commentId, draft, signal }) {
      commentViewSchema.parse(await write("update", { commentId, draft }, signal));
    },
    async delete({ commentId, signal }) {
      if ((await write("delete", { commentId }, signal)) !== null)
        throw new Error("Invalid Supabase delete response");
    },
    async getViewerCommentPolicy(signal) {
      return viewerCommentPolicySchema.parse(await rpc("thread_spool_policy", {}, signal));
    },
  };
}
