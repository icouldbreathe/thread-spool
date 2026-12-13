import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import type { ThreadSpoolAdapter, ThreadSpoolErrorCode } from "@icouldbreathe/thread-spool";
import { fixtureAuthor } from "./data.ts";
import { createFixtureRequests } from "./requests.ts";
import { createFixtureStore } from "./store.ts";

/** Alice is signed in and may change her own comments; Morgan moderates; a guest is signed out. */
export type FixtureViewer = "alice" | "morgan" | "guest";
/** The data a fixture starts with: hand-written discussions, or counts the seed generates. */
export type FixtureDataset = "realistic" | "edgeCases" | "generated";
export interface FixtureSeed {
  /** The source of the data. The counts and `deletedParent` apply to "generated" only. */
  dataset: FixtureDataset;
  rootCount: number;
  replyCount: number;
  nestedDepth: number;
  mixedAuthors: boolean;
  deletedParent: boolean;
  /** The first root is one plain line, not the long prose sample. Left out, it is the sample. */
  plainRoot?: boolean;
  /** Keeps only the root thread with this key of the hand-written "realistic" or "edgeCases" dataset. */
  thread?: string;
}
export interface FixtureFailure {
  target: keyof ThreadSpoolAdapter | "continuation";
  kind: "default" | "unknown" | ThreadSpoolErrorCode;
  userMessage?: string;
}
export interface FixtureRequest {
  readonly id: number;
  readonly operation: keyof ThreadSpoolAdapter;
  readonly args: Readonly<Record<string, unknown>>;
  readonly status: "pending" | "success" | "error" | "cancelled";
  readonly error?: { readonly name: string; readonly message: string; readonly code?: string };
}
export interface FixtureEvent {
  readonly type: "start" | "success" | "error" | "cancelled";
  readonly request: FixtureRequest;
}
/** What the panel shows: requests in flight, those held, and the failure waiting to fire. */
export interface FixtureStatus {
  readonly pending: number;
  readonly held: number;
  /** New requests are held. */
  readonly holding: boolean;
  readonly armed: Readonly<FixtureFailure> | null;
}
export interface FixtureOptions {
  seed?: Partial<FixtureSeed>;
  viewer?: FixtureViewer;
  delayMs?: number;
  /** Delay for create, update and delete; reads and policy use `delayMs`. Defaults to `delayMs`. */
  writeDelayMs?: number;
  /** Starts held, as `setHold(true)` does. */
  holdRequests?: boolean;
  /**
   * Fails the first matching request that is not aborted. A request that consumed
   * it and is aborted, as when React StrictMode replays effects, hands it back.
   */
  initialFailure?: FixtureFailure;
  includeRootTotal?: boolean;
  now?: () => number;
  onEvent?: (event: FixtureEvent) => void;
}
export interface FixtureRuntime {
  adapter: ThreadSpoolAdapter;
  configure(settings: {
    viewer?: FixtureViewer;
    delayMs?: number;
    writeDelayMs?: number;
    includeRootTotal?: boolean;
  }): void;
  /**
   * Arms one failure while the fixture runs, by the rule of `initialFailure`: the first
   * matching unaborted request uses it up and an aborted one hands it back. Null disarms.
   */
  armFailure(failure: FixtureFailure | null): void;
  /** While held, new requests stay pending. Releasing starts their normal delay. */
  setHold(hold: boolean): void;
  /** A new object whenever a value changes, so it is safe for change detection. */
  getStatus(): FixtureStatus;
  /** Calls the listener after each status change; returns the unsubscribe. */
  subscribe(listener: () => void): () => void;
  dispose(): void;
}

export const defaultFixtureSeed: FixtureSeed = {
  dataset: "generated",
  rootCount: 24,
  replyCount: 45,
  nestedDepth: 5,
  mixedAuthors: true,
  deletedParent: true,
};
export const defaultDelayMs = 40;
/** One root without replies, for stories that need a single comment. */
export const smallFixtureDataset = {
  rootCount: 1,
  replyCount: 0,
  nestedDepth: 0,
  deletedParent: false,
} satisfies Partial<FixtureSeed>;

export function createFixtureRuntime(options: FixtureOptions = {}): FixtureRuntime {
  const seed: FixtureSeed = { ...defaultFixtureSeed, ...options.seed };
  if (!["realistic", "edgeCases", "generated"].includes(seed.dataset))
    throw new Error(`Unknown fixture dataset: ${String(seed.dataset)}`);
  for (const value of [seed.rootCount, seed.replyCount, seed.nestedDepth])
    if (!Number.isSafeInteger(value) || value < 0)
      throw new Error("Fixture counts must be nonnegative integers");
  let settings = {
    viewer: options.viewer ?? "alice",
    includeRootTotal: options.includeRootTotal ?? true,
  };
  const requests = createFixtureRequests({
    delayMs: options.delayMs ?? defaultDelayMs,
    writeDelayMs: options.writeDelayMs,
    holdRequests: options.holdRequests,
    initialFailure: options.initialFailure,
    onEvent: options.onEvent,
  });
  const store = createFixtureStore(seed, options.now ?? Date.now);
  const adapter: ThreadSpoolAdapter = {
    getViewer(input) {
      const viewer = settings.viewer;
      const signedIn = viewer !== "guest";
      const moderator = viewer === "morgan";
      return requests.run("getViewer", { ...input }, input.signal, () => ({
        id: signedIn ? viewer : null,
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
    getRootComments(input) {
      const includeRootTotal = settings.includeRootTotal;
      return requests.run("getRootComments", { ...input }, input.signal, () =>
        store.getRootComments(input, includeRootTotal),
      );
    },
    getReplies(input) {
      return requests.run("getReplies", { ...input }, input.signal, () => store.getReplies(input));
    },
    create(input) {
      return requests.run("create", { ...input }, input.signal, () => {
        const author = fixtureAuthor(settings.viewer, input.draft.guestName);
        if (!author) throw new ThreadSpoolError("invalid-input");
        return store.create(input, author);
      });
    },
    update(input) {
      return requests.run("update", { ...input }, input.signal, () => store.update(input));
    },
    delete(input) {
      return requests.run("delete", { ...input }, input.signal, () => store.delete(input));
    },
  };
  return {
    adapter,
    configure(next) {
      settings = { ...settings, ...next };
      if (next.delayMs !== undefined) requests.setDelay(next.delayMs);
      if (next.writeDelayMs !== undefined) requests.setWriteDelay(next.writeDelayMs);
    },
    armFailure: requests.armFailure,
    setHold: requests.setHold,
    getStatus: requests.getStatus,
    subscribe: requests.subscribe,
    dispose: requests.dispose,
  };
}
