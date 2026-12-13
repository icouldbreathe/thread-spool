import type { ThreadSpoolAdapter } from "./adapter";
import { replySliceSchema, rootCommentPageSchema } from "./models/commentTree";
import { viewerSchema } from "./models/viewer";

interface ResultSchema<Result> {
  safeParse(value: unknown): { success: true; data: Result } | { success: false; error: Error };
}

/** A malformed result is an integration bug, so it stays an unknown error. */
function check<Result>(schema: ResultSchema<Result>, method: string, value: unknown): Result {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new Error(`The adapter's ${method} returned a malformed result`, { cause: result.error });
}

/**
 * Wraps an adapter so that its reads are validated before the discussion sees
 * them, with unknown fields removed.
 *
 * Writes pass through unchecked: a write is already persisted when it resolves,
 * so failing it there would report a saved comment as not posted. The discussion
 * reads the comment a write returns itself and ignores one that is malformed.
 */
export function validateThreadSpoolAdapter(adapter: ThreadSpoolAdapter): ThreadSpoolAdapter {
  // Each method is called on the adapter, so one written as a class keeps `this`.
  return {
    getRootComments: async (params) =>
      check(rootCommentPageSchema, "getRootComments", await adapter.getRootComments(params)),
    getReplies: async (params) =>
      check(replySliceSchema, "getReplies", await adapter.getReplies(params)),
    getViewer: async (params) => check(viewerSchema, "getViewer", await adapter.getViewer(params)),
    create: (params) => adapter.create(params),
    update: (params) => adapter.update(params),
    delete: (params) => adapter.delete(params),
  };
}
