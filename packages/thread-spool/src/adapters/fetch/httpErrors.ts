import { OperationError, type OperationErrorKind } from "@/core/errors";

export const handleHttpError = (status: number, data: unknown): never => {
  const cause = { status, data };
  let kind: OperationErrorKind;
  switch (status) {
    case 401:
      kind = "unauthenticated";
      break;
    case 403:
      kind = "forbidden";
      break;
    case 404:
      kind = "not-found";
      break;
    case 400:
    case 422:
      kind = "invalid-input";
      break;
    case 429:
      kind = "rate-limited";
      break;
    case 500:
    case 502:
    case 503:
    case 504:
      kind = "unavailable";
      break;
    default:
      throw new Error(`Unexpected HTTP status ${status}`, { cause });
  }
  const message = data && typeof data === "object" && "error" in data ? data.error : undefined;
  const userMessage =
    kind === "invalid-input" && typeof message === "string"
      ? message.trim() || undefined
      : undefined;
  throw new OperationError(kind, { cause, userMessage });
};
