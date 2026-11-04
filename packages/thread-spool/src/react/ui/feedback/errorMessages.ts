import { ThreadSpoolError, type ThreadSpoolErrorCode } from "@/core/errors";

const messages: Record<ThreadSpoolErrorCode, string> = {
  unauthenticated: "Please sign in to continue.",
  forbidden: "You don’t have permission to do that.",
  "invalid-input": "Check your input and try again.",
  "not-found": "The requested comment or discussion couldn’t be found.",
  "rate-limited": "Too many requests. Please wait before trying again.",
  "invalid-continuation": "Couldn’t load replies. Please try again.",
  unavailable: "We couldn’t confirm that the request completed.",
};

export function getErrorMessage(error: unknown, fallback: string): string {
  if (!(error instanceof ThreadSpoolError) || !Object.hasOwn(messages, error.code)) return fallback;
  return (
    (typeof error.userMessage === "string" && error.userMessage.trim()) || messages[error.code]
  );
}
