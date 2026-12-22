import {
  ThreadSpoolError,
  isThreadSpoolErrorCode,
  type ThreadSpoolErrorCode,
} from "../core/errors";

export interface NormalizeThreadSpoolErrorOptions {
  code?: ThreadSpoolErrorCode;
  /** HTTP failure status, or zero when the transport received no response. */
  status?: number;
  /** Text that is safe to show, already translated. Never taken from the cause. */
  userMessage?: string;
}

const httpErrorCodes = new Map<number, ThreadSpoolErrorCode>([
  [0, "unavailable"],
  [400, "invalid-input"],
  [401, "unauthenticated"],
  [403, "forbidden"],
  [404, "not-found"],
  [422, "invalid-input"],
  [429, "rate-limited"],
]);

/**
 * Turns an HTTP `status` or a `code` into a `ThreadSpoolError`. Without a match, returns the cause
 * as an ordinary `Error`.
 */
export function normalizeThreadSpoolError(
  cause: unknown,
  { code, status, userMessage }: NormalizeThreadSpoolErrorOptions = {},
): Error {
  if (cause instanceof ThreadSpoolError) return cause;

  const resolvedCode = isThreadSpoolErrorCode(code)
    ? code
    : (httpErrorCodes.get(status ?? -1) ??
      (typeof status === "number" && Number.isInteger(status) && status >= 500 && status <= 599
        ? "unavailable"
        : undefined));

  if (resolvedCode) return new ThreadSpoolError(resolvedCode, { cause, userMessage });

  return cause instanceof Error ? cause : new Error("Operation failed", { cause });
}
