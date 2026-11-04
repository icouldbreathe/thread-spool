const threadSpoolErrorCodes = [
  "unauthenticated",
  "forbidden",
  "invalid-input",
  "not-found",
  "rate-limited",
  "unavailable",
  "invalid-continuation",
] as const;

export type ThreadSpoolErrorCode = (typeof threadSpoolErrorCodes)[number];

export function isThreadSpoolErrorCode(value: unknown): value is ThreadSpoolErrorCode {
  return typeof value === "string" && threadSpoolErrorCodes.some((code) => code === value);
}

export interface ThreadSpoolErrorOptions extends ErrorOptions {
  /** Safe display text, already translated for the current language. */
  userMessage?: string;
}

export class ThreadSpoolError extends Error {
  readonly code: ThreadSpoolErrorCode;
  readonly userMessage?: string;

  constructor(code: ThreadSpoolErrorCode, options?: ThreadSpoolErrorOptions) {
    super(`Operation failed: ${code}`, options);
    this.name = "ThreadSpoolError";
    this.code = code;
    this.userMessage = options?.userMessage;
  }
}
