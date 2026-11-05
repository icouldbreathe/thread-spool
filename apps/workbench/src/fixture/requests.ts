import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import type { ThreadSpoolAdapter } from "@icouldbreathe/thread-spool";
import type { FixtureEvent, FixtureFailure, FixtureRequest, FixtureSnapshot } from "./runtime.ts";

export function createFixtureRequests(
  initialDelay: number,
  onEvent?: (event: FixtureEvent) => void,
  holdRequests = false,
) {
  // Allocate the lifetime controller lazily so constructing an unused runtime
  // (for example StrictMode's discarded initializer) holds no live resource.
  let lifetime: AbortController | null = null;
  let disposed = false;
  const listeners = new Set<() => void>();
  let delayMs = initialDelay;
  let nextId = 1;
  let nextReplySize: number | undefined;
  let replyLimitVersion = 0;
  let snapshot: FixtureSnapshot = { armedFailure: null, requests: [] };

  function publish(next: FixtureSnapshot) {
    snapshot = next;
    for (const listener of listeners) listener();
  }

  function record(type: FixtureEvent["type"], request: FixtureRequest) {
    const found = snapshot.requests.some((entry) => entry.id === request.id);
    const requests = found
      ? snapshot.requests.map((entry) => (entry.id === request.id ? request : entry))
      : [...snapshot.requests, request].slice(-200);
    // An outcome for an evicted/cleared request must not resurrect old entries.
    if (type === "start" || found) publish({ ...snapshot, requests });
    if (!disposed) {
      try {
        onEvent?.(structuredClone({ type, request }));
      } catch {
        // Observation is best effort and cannot turn a committed write into a failure.
      }
    }
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setDelay(value: number) {
      delayMs = value;
    },
    armFailure(failure: FixtureFailure | null) {
      publish({ ...snapshot, armedFailure: failure ? { ...failure } : null });
    },
    limitNextReply(size: number) {
      if (!Number.isSafeInteger(size) || size < 0)
        throw new Error("Reply limit must be a nonnegative integer");
      nextReplySize = size;
      replyLimitVersion++;
    },
    clearJournal() {
      publish({ ...snapshot, requests: [] });
    },
    dispose() {
      disposed = true;
      onEvent = undefined;
      listeners.clear();
      lifetime?.abort(new DOMException("Fixture disposed", "AbortError"));
    },
    async run<T>(
      operation: keyof ThreadSpoolAdapter,
      input: Readonly<Record<string, unknown>>,
      signal: AbortSignal | undefined,
      work: (replySize?: number) => T,
    ): Promise<T> {
      if (disposed) throw new DOMException("Fixture disposed", "AbortError");
      const controller = (lifetime ??= new AbortController());
      const combined = signal ? AbortSignal.any([signal, controller.signal]) : controller.signal;
      combined.throwIfAborted();
      const args = { ...input };
      delete args.signal;
      const request: FixtureRequest = {
        id: nextId++,
        operation,
        args: structuredClone(args),
        status: "pending",
      };
      const failure = snapshot.armedFailure;
      const matched =
        failure &&
        (failure.target === operation ||
          (failure.target === "continuation" &&
            operation === "getReplies" &&
            args.continuation !== undefined))
          ? failure
          : null;
      const waitMs = delayMs;
      const replySize = operation === "getReplies" ? nextReplySize : undefined;
      const replyVersion = replyLimitVersion;
      if (operation === "getReplies") nextReplySize = undefined;
      if (matched) publish({ ...snapshot, armedFailure: null });
      record("start", request);
      try {
        await new Promise<void>((resolve, reject) => {
          const abort = () => {
            clearTimeout(timer);
            reject(combined.reason);
          };
          const timer = holdRequests
            ? undefined
            : setTimeout(() => {
                combined.removeEventListener("abort", abort);
                resolve();
              }, waitMs);
          combined.addEventListener("abort", abort, { once: true });
          if (combined.aborted) abort();
        });
        combined.throwIfAborted();
        if (matched) {
          if (matched.kind === "unknown") throw new Error("Fixture operation failed.");
          if (matched.kind !== "default")
            throw new ThreadSpoolError(matched.kind, { userMessage: matched.userMessage });
          if (matched.target === "continuation") throw new ThreadSpoolError("invalid-continuation");
          if (operation === "create" || operation === "update" || operation === "delete")
            throw new ThreadSpoolError("invalid-input", { userMessage: matched.userMessage });
          throw new Error("Fixture read failed. Retry to restore comments.");
        }
        const value = work(replySize);
        record("success", { ...request, status: "success" });
        return value;
      } catch (error) {
        // A failed or cancelled reply read did not consume its one-shot size.
        // A newer limit supersedes this one even if another read already consumed it.
        if (
          operation === "getReplies" &&
          replySize !== undefined &&
          nextReplySize === undefined &&
          replyVersion === replyLimitVersion
        )
          nextReplySize = replySize;
        const status = combined.aborted ? "cancelled" : "error";
        record(status, {
          ...request,
          status,
          error:
            error instanceof Error
              ? {
                  name: error.name,
                  message: error.message,
                  ...(error instanceof ThreadSpoolError ? { code: error.code } : {}),
                }
              : { name: "Error", message: String(error) },
        });
        throw error;
      }
    },
  };
}
