import { z } from "zod";
import type { CreatedComment, ThreadSpoolAdapter, UpdatedComment } from "./adapter";
import { commentSchema } from "./models/comment";
import { replySliceSchema, rootPageSchema } from "./models/commentTree";
import { viewerSchema } from "./models/viewer";

interface ResultSchema<Result> {
  safeParse(value: unknown): { success: true; data: Result } | { success: false; error: Error };
}

const writeResultSchema = z.object({ comment: commentSchema });

/** A malformed read is an integration bug, so it stays an unknown error. */
function check<Result>(schema: ResultSchema<Result>, method: string, value: unknown): Result {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new Error(`The adapter's ${method} returned a malformed result`, { cause: result.error });
}

/**
 * A write is already saved when it resolves, so a malformed result is reported
 * rather than thrown, and passed on as it came: failing the write would report a
 * saved comment as not posted.
 */
function report(
  method: string,
  value: CreatedComment | UpdatedComment,
): CreatedComment | UpdatedComment {
  const result = writeResultSchema.safeParse(value);
  if (result.success) return result.data;
  console.error(
    `ThreadSpool: the adapter's ${method} saved the comment but returned a malformed result.`,
    result.error,
  );
  return value;
}

/**
 * Wraps an adapter so that its results are checked against the schemas while it is
 * being built, with unknown fields removed from well-formed ones. Meant for
 * development: without it the discussion shows what it can of a malformed result.
 *
 * A malformed read rejects. A malformed create or update result is logged and
 * passed on, since the write itself succeeded.
 */
export function validateThreadSpoolAdapter(adapter: ThreadSpoolAdapter): ThreadSpoolAdapter {
  // Each method is called on the adapter, so one written as a class keeps `this`.
  return {
    getRoots: async (params) => check(rootPageSchema, "getRoots", await adapter.getRoots(params)),
    getReplies: async (params) =>
      check(replySliceSchema, "getReplies", await adapter.getReplies(params)),
    getViewer: async (params) => check(viewerSchema, "getViewer", await adapter.getViewer(params)),
    create: async (params) => report("create", await adapter.create(params)),
    update: async (params) => report("update", await adapter.update(params)),
    delete: (params) => adapter.delete(params),
  };
}
