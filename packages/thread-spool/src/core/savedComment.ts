import { commentSchema, type Comment } from "./models/comment";

/**
 * What the discussion takes from a write result. A write is already saved when it
 * resolves, so a result that is not what the contract asks for must not fail it.
 * `comment` is then null and the discussion shows the comment only once its
 * collections refetch. `id` is kept when it can still be read, so the new
 * comment is highlighted.
 */
export interface SavedComment {
  id: string | null;
  comment: Comment | null;
}

/** Reads the comment from a create or update result, tolerating a malformed one. */
export function readSavedComment(method: "create" | "update", result: unknown): SavedComment {
  const candidate = (result as { comment?: unknown } | null | undefined)?.comment;
  const parsed = commentSchema.safeParse(candidate);
  if (parsed.success) return { id: parsed.data.id, comment: parsed.data };
  console.warn(
    `ThreadSpool: the adapter's ${method} did not return a valid comment; the discussion will show the comment once it refetches.`,
  );
  const id = (candidate as { id?: unknown } | null | undefined)?.id;
  return { id: typeof id === "string" && id !== "" ? id : null, comment: null };
}
