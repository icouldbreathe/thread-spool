import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import type { ThreadSpoolAdapter } from "@icouldbreathe/thread-spool";
import type { FixtureEvent, FixtureFailure, FixtureRequest, FixtureStatus } from "./runtime.ts";

interface RequestOptions {
  delayMs: number;
  writeDelayMs?: number;
  holdRequests?: boolean;
  initialFailure?: FixtureFailure;
  onEvent?: (event: FixtureEvent) => void;
}

const writes = new Set<keyof ThreadSpoolAdapter>(["create", "update", "delete"]);

export function createFixtureRequests({
  delayMs: initialDelay,
  writeDelayMs: initialWriteDelay,
  holdRequests = false,
  initialFailure,
  onEvent,
}: RequestOptions) {
  // Allocate the lifetime controller lazily so constructing an unused runtime
  // (for example StrictMode's discarded initializer) holds no live resource.
  let lifetime: AbortController | null = null;
  let disposed = false;
  let delayMs = initialDelay;
  let writeDelayMs = initialWriteDelay;
  let nextId = 1;
  // The creation-time failure: used up by an unaborted matching request, handed
  // back when the request that consumed it is aborted.
  let armed: FixtureFailure | null = initialFailure ? { ...initialFailure } : null;
  let holding = holdRequests;
  let pending = 0;
  // Starts the delay of each held request; releasing calls them, aborting removes them.
  const held = new Set<() => void>();
  const listeners = new Set<() => void>();
  let status: FixtureStatus = snapshot();

  function snapshot(): FixtureStatus {
    return { pending, held: held.size, holding, armed: armed && { ...armed } };
  }
  // Every change goes through here, so the status object only changes when a value does.
  function publish() {
    const next = snapshot();
    if (
      next.pending === status.pending &&
      next.held === status.held &&
      next.holding === status.holding &&
      JSON.stringify(next.armed) === JSON.stringify(status.armed)
    )
      return;
    status = next;
    for (const listener of [...listeners]) listener();
  }

  function record(type: FixtureEvent["type"], request: FixtureRequest) {
    if (!disposed) {
      try {
        onEvent?.(structuredClone({ type, request }));
      } catch {
        // Observation is best effort and cannot turn a committed write into a failure.
      }
    }
  }

  return {
    setDelay(value: number) {
      delayMs = value;
    },
    setWriteDelay(value: number) {
      writeDelayMs = value;
    },
    /** Arms one failure, replacing any armed one; null disarms. It follows the initial failure's rule. */
    armFailure(failure: FixtureFailure | null) {
      armed = failure ? { ...failure } : null;
      publish();
    },
    /** While holding, new requests stay pending. Releasing starts each held request's normal delay. */
    setHold(hold: boolean) {
      if (holding === hold) return;
      holding = hold;
      if (!hold) for (const start of [...held]) start();
      publish();
    },
    getStatus: () => status,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    dispose() {
      disposed = true;
      onEvent = undefined;
      lifetime?.abort(new DOMException("Fixture disposed", "AbortError"));
      listeners.clear();
    },
    async run<T>(
      operation: keyof ThreadSpoolAdapter,
      input: Readonly<Record<string, unknown>>,
      signal: AbortSignal | undefined,
      work: () => T,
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
      const matched =
        armed &&
        (armed.target === operation ||
          (armed.target === "continuation" &&
            operation === "getReplies" &&
            args.continuation !== undefined))
          ? armed
          : null;
      const waitMs = (writes.has(operation) ? writeDelayMs : undefined) ?? delayMs;
      if (matched) armed = null;
      pending++;
      // StrictMode replays effects by aborting a request and starting its replacement
      // in the same commit, so the failure must return synchronously on abort.
      let returned = false;
      const returnFailure = () => {
        if (!matched || returned) return;
        returned = true;
        // A failure armed since then is the newer choice and stays.
        armed ??= matched;
        publish();
      };
      record("start", request);
      try {
        await new Promise<void>((resolve, reject) => {
          let timer: ReturnType<typeof setTimeout> | undefined;
          const start = () => {
            held.delete(start);
            timer = setTimeout(() => {
              combined.removeEventListener("abort", abort);
              resolve();
            }, waitMs);
          };
          const abort = () => {
            clearTimeout(timer);
            held.delete(start);
            returnFailure();
            reject(combined.reason);
          };
          combined.addEventListener("abort", abort, { once: true });
          if (combined.aborted) abort();
          else if (holding) held.add(start);
          else start();
          publish();
        });
        combined.throwIfAborted();
        if (matched) {
          if (matched.kind === "unknown") throw new Error("Fixture operation failed.");
          if (matched.kind !== "default")
            throw new ThreadSpoolError(matched.kind, { userMessage: matched.userMessage });
          if (matched.target === "continuation") throw new ThreadSpoolError("invalid-continuation");
          if (writes.has(operation))
            throw new ThreadSpoolError("invalid-input", { userMessage: matched.userMessage });
          throw new Error("Fixture read failed. Retry to restore comments.");
        }
        const value = work();
        record("success", { ...request, status: "success" });
        return value;
      } catch (error) {
        // An abort between the timer and this continuation bypasses the listener.
        if (combined.aborted) returnFailure();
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
      } finally {
        pending--;
        publish();
      }
    },
  };
}
