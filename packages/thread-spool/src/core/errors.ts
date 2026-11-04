export type OperationErrorKind =
  | "unauthenticated"
  | "forbidden"
  | "invalid-input"
  | "not-found"
  | "rate-limited"
  | "unavailable"
  | "invalid-continuation";

export interface OperationErrorOptions extends ErrorOptions {
  /** Safe display text, already translated for the current language. */
  userMessage?: string;
}

export class OperationError extends Error {
  readonly kind: OperationErrorKind;
  readonly userMessage?: string;

  constructor(kind: OperationErrorKind, options?: OperationErrorOptions) {
    super(`Operation failed: ${kind}`, options);
    this.name = "OperationError";
    this.kind = kind;
    this.userMessage = options?.userMessage;
  }
}
