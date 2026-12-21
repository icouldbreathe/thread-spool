import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import type { Comment, CommentAuthor, ThreadSpoolAdapter } from "@icouldbreathe/thread-spool";
import { createMockStore } from "./store.ts";

/** The comments of one discussion, and the ids among them that are deleted (shown as tombstones). */
export interface MockDiscussion {
  comments: readonly Comment[];
  deleted?: Iterable<string>;
}

/** Who is reading: a signed-in account (optionally a moderator), or null for a guest. */
export type MockViewer = {
  account: Extract<CommentAuthor, { kind: "authenticated" }>;
  moderator?: boolean;
} | null;

export interface MockAdapterOptions {
  /** Builds a discussion the first time it is read. A thrown error fails that request. */
  seed(discussionId: string): MockDiscussion;
  /** Read on each request, so the viewer can change while the adapter lives. */
  viewer(): MockViewer;
  /** The clock for the time of created and edited comments. Defaults to `Date.now`. */
  now?: () => number;
  /**
   * Runs the work of one operation, so a caller can add delay, failures or logging.
   * The default resolves asynchronously and rejects when the signal is already aborted.
   */
  run?<T>(
    operation: keyof ThreadSpoolAdapter,
    input: Readonly<Record<string, unknown>> & { signal?: AbortSignal },
    work: () => T,
  ): Promise<T>;
}

async function defaultRun<T>(
  _operation: keyof ThreadSpoolAdapter,
  input: { signal?: AbortSignal },
  work: () => T,
): Promise<T> {
  input.signal?.throwIfAborted();
  return work();
}

/** An in-memory ThreadSpoolAdapter for stories, demos and tests. Nothing is persisted. */
export function createMockAdapter(options: MockAdapterOptions): ThreadSpoolAdapter {
  const store = createMockStore(options.seed, options.now ?? Date.now);
  const run = options.run ?? defaultRun;

  return {
    getViewer(input) {
      const viewer = options.viewer();
      const signedIn = viewer !== null;
      const moderator = viewer?.moderator === true;

      return run("getViewer", { ...input }, () => ({
        id: viewer ? viewer.account.id : null,
        permissions: {
          canComment: true,
          canReply: true,
          canEditOwn: signedIn,
          canEditAny: moderator,
          canDeleteOwn: signedIn,
          canDeleteAny: moderator,
        },
        limits: { editOwnWithinSeconds: 3600, deleteOwnWithinSeconds: 3600 },
      }));
    },

    getRoots(input) {
      return run("getRoots", { ...input }, () => store.getRoots(input));
    },

    getReplies(input) {
      return run("getReplies", { ...input }, () => store.getReplies(input));
    },

    create(input) {
      return run("create", { ...input }, () => {
        const viewer = options.viewer();
        const guestName = input.draft.guestName;

        const author: CommentAuthor | null = viewer
          ? viewer.account
          : guestName
            ? { kind: "guest", displayName: guestName }
            : null;
        if (!author) throw new ThreadSpoolError("invalid-input");

        return store.create(input, author);
      });
    },

    update(input) {
      return run("update", { ...input }, () => store.update(input));
    },

    delete(input) {
      return run("delete", { ...input }, () => store.delete(input));
    },
  };
}
