import type { ThreadSpoolAdapter } from "@icouldbreathe/thread-spool";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  commentViewSchema,
  replySliceSchema,
  rootPageSchema,
  viewerSchema,
} from "@icouldbreathe/thread-spool/schema";
import { fromItems, fromPolicy, fromView, toDraft } from "./backend.ts";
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
    async getRoots({ discussionId, sortBy, page, limit, previewLimit, signal }) {
      return rootPageSchema.parse(
        fromItems(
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
        ),
      );
    },
    async getReplies({ discussionId, parentId, limit, continuation, signal }) {
      return replySliceSchema.parse(
        fromItems(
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
        ),
      );
    },
    async create({ discussionId, draft, signal }) {
      const created = await write("create", { discussionId, draft: toDraft(draft) }, signal);
      return { comment: commentViewSchema.parse(fromView(created)).comment };
    },
    async update({ commentId, draft, signal }) {
      const updated = await write("update", { commentId, draft }, signal);
      return { comment: commentViewSchema.parse(fromView(updated)).comment };
    },
    async delete({ commentId, signal }) {
      if ((await write("delete", { commentId }, signal)) !== null)
        throw new Error("Invalid Supabase delete response");
    },
    async getViewer({ signal }) {
      return viewerSchema.parse(fromPolicy(await rpc("thread_spool_policy", {}, signal)));
    },
  };
}
