/**
 * Local-storage draft persistence for the comment form.
 *
 * The single home for the `typeof window` guard and storage hardening:
 * blocked or quota-failing storage degrades to a silent no-op, and drafts
 * are scoped per discussion (`thread-spool:draft:<discussionId>`). Drafts
 * are only touched when the host enables them via
 * `ThreadSpoolConfig.draftsEnabled`.
 *
 * Note on the `draftsActive` parameter below: callers pass the *combined*
 * flag (per-form opt-in AND host config), not the raw
 * `ThreadSpoolConfig.draftsEnabled` value. The name is deliberate so the
 * double-negation is visible at each call site.
 */

export interface CommentDraftStorage {
  input: string;
  displayName: string;
}

const DRAFT_KEY_PREFIX = "thread-spool:draft:";

function draftKey(discussionId: string): string {
  return `${DRAFT_KEY_PREFIX}${discussionId}`;
}

/**
 * Read this discussion's saved draft. Returns null when drafts are
 * disabled, no browser global exists (SSR), no draft is saved, or the
 * stored value is corrupted.
 */
export function readDraft(
  discussionId: string,
  draftsActive: boolean
): CommentDraftStorage | null {
  if (!draftsActive || typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(draftKey(discussionId));
    if (!raw) return null;

    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed !== "object" ||
      parsed === null ||
      typeof (parsed as Record<string, unknown>).input !== "string" ||
      typeof (parsed as Record<string, unknown>).displayName !== "string"
    ) {
      return null;
    }

    return {
      input: (parsed as { input: string }).input,
      displayName: (parsed as { displayName: string }).displayName,
    };
  } catch {
    // Corrupted or inaccessible storage: degrade to no draft.
    return null;
  }
}

/**
 * Save this discussion's draft. Blocked or quota-failing storage degrades
 * to a silent no-op.
 */
export function writeDraft(
  discussionId: string,
  draftsActive: boolean,
  draft: CommentDraftStorage,
  maxCommentLength?: number
): void {
  if (!draftsActive || typeof window === "undefined") return;

  if (draft.input.trim() === "" && draft.displayName.trim() === "") {
    clearDraft(discussionId, draftsActive);
    return;
  }

  try {
    const input =
      maxCommentLength !== undefined && draft.input.length > maxCommentLength
        ? draft.input.slice(0, maxCommentLength)
        : draft.input;

    window.localStorage.setItem(
      draftKey(discussionId),
      JSON.stringify({ input, displayName: draft.displayName })
    );
  } catch {
    // Blocked or quota-failing storage: silent no-op.
  }
}

/** Remove this discussion's saved draft. Silent no-op in all degraded cases. */
export function clearDraft(
  discussionId: string,
  draftsActive: boolean
): void {
  if (!draftsActive || typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(draftKey(discussionId));
  } catch {
    // Blocked or quota-failing storage: silent no-op.
  }
}
