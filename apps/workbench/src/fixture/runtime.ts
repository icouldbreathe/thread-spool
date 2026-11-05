import type { ThreadSpoolAdapter, ThreadSpoolErrorCode } from "@icouldbreathe/thread-spool";
import { createFixtureRequests } from "./requests.ts";
import { createFixtureStore } from "./store.ts";

export type FixtureViewer = "alice" | "guest";
export interface FixtureSeed {
  rootCount: number;
  replyCount: number;
  nestedDepth: number;
  mixedAuthors: boolean;
  deletedParent: boolean;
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
export interface FixtureSnapshot {
  readonly armedFailure: FixtureFailure | null;
  readonly requests: readonly FixtureRequest[];
}
export interface FixtureOptions {
  seed?: Partial<FixtureSeed>;
  viewer?: FixtureViewer;
  delayMs?: number;
  holdRequests?: boolean;
  includeRootTotal?: boolean;
  now?: () => number;
  onEvent?: (event: FixtureEvent) => void;
}
export interface FixtureRuntime {
  adapter: ThreadSpoolAdapter;
  configure(settings: {
    viewer?: FixtureViewer;
    delayMs?: number;
    includeRootTotal?: boolean;
  }): void;
  armFailure(failure: FixtureFailure | null): void;
  limitNextReply(size: number): void;
  clearJournal(): void;
  getSnapshot(): FixtureSnapshot;
  subscribe(listener: () => void): () => void;
  dispose(): void;
}

export function createFixtureRuntime(options: FixtureOptions = {}): FixtureRuntime {
  const seed: FixtureSeed = {
    rootCount: 24,
    replyCount: 45,
    nestedDepth: 5,
    mixedAuthors: true,
    deletedParent: true,
    ...options.seed,
  };
  for (const value of [seed.rootCount, seed.replyCount, seed.nestedDepth])
    if (!Number.isSafeInteger(value) || value < 0)
      throw new Error("Fixture counts must be nonnegative integers");
  let settings = {
    viewer: options.viewer ?? "alice",
    includeRootTotal: options.includeRootTotal ?? true,
  };
  const requests = createFixtureRequests(
    options.delayMs ?? 40,
    options.onEvent,
    options.holdRequests,
  );
  const store = createFixtureStore(seed, options.now ?? Date.now);
  const adapter: ThreadSpoolAdapter = {
    getViewerCommentPolicy(signal) {
      const viewer = settings.viewer;
      return requests.run("getViewerCommentPolicy", {}, signal, () => ({
        identity: viewer === "alice" ? { provider: "github", id: "alice" } : null,
        canModerate: viewer === "alice",
        editWindowSeconds: 3600,
      }));
    },
    getRootComments(input) {
      const includeRootTotal = settings.includeRootTotal;
      return requests.run("getRootComments", { ...input }, input.signal, () =>
        store.getRootComments(input, includeRootTotal),
      );
    },
    getReplies(input) {
      return requests.run("getReplies", { ...input }, input.signal, (size) =>
        store.getReplies(input, size),
      );
    },
    create(input) {
      return requests.run("create", { ...input }, input.signal, () => store.create(input));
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
    },
    armFailure: requests.armFailure,
    limitNextReply: requests.limitNextReply,
    clearJournal: requests.clearJournal,
    getSnapshot: requests.getSnapshot,
    subscribe: requests.subscribe,
    dispose: requests.dispose,
  };
}
