import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import type { ThreadSpoolAdapter } from "@icouldbreathe/thread-spool";
import type { FixtureEvent, FixtureFailure, FixtureRequest } from "./runtime.ts";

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
    dispose() {
      disposed = true;
      onEvent = undefined;
      lifetime?.abort(new DOMException("Fixture disposed", "AbortError"));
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
      // StrictMode replays effects by aborting a request and starting its replacement
      // in the same commit, so the failure must return synchronously on abort.
      let returned = false;
      const returnFailure = () => {
        if (!matched || returned) return;
        returned = true;
        armed = matched;
      };
      record("start", request);
      try {
        await new Promise<void>((resolve, reject) => {
          const abort = () => {
            clearTimeout(timer);
            returnFailure();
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
      }
    },
  };
}
