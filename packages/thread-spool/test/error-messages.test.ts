import { describe, expect, it } from "vitest";
import { OperationError, type OperationErrorKind } from "@/core/errors";
import { getErrorMessage } from "@/react/ui/feedback/errorMessages";
import { validateCommentContent, validateDisplayName } from "@/core/validation";

describe("UI failure messages", () => {
  it.each<[OperationErrorKind, string]>([
    ["unauthenticated", "Please sign in to continue."],
    ["forbidden", "You don’t have permission to do that."],
    ["invalid-input", "Check your input and try again."],
    ["not-found", "The requested comment or discussion couldn’t be found."],
    ["rate-limited", "Too many requests. Please wait before trying again."],
    ["unavailable", "We couldn’t confirm that the request completed."],
  ])("displays understood %s failures independently of caller context", (kind, message) => {
    const error = new OperationError(kind, { cause: new Error("private") });
    expect(getErrorMessage(error, "load fallback")).toBe(message);
    expect(getErrorMessage(error, "write fallback")).toBe(message);
    expect(
      getErrorMessage(
        new OperationError(kind, { userMessage: "  Translated detail  " }),
        "fallback",
      ),
    ).toBe("Translated detail");
    for (const userMessage of ["   ", 123, null]) {
      Object.defineProperty(error, "userMessage", { value: userMessage, configurable: true });
      expect(getErrorMessage(error, "fallback")).toBe(message);
    }
  });
  it.each([
    new Error("secret"),
    "secret",
    null,
    undefined,
    42,
    { kind: "forbidden", userMessage: "secret" },
  ])("hides unknown diagnostics %s", (error) => {
    expect(getErrorMessage(error, "load fallback")).toBe("load fallback");
    expect(getErrorMessage(error, "write fallback")).toBe("write fallback");
  });
  it.each(["database", "toString", "__proto__"])(
    "rejects unsupported runtime kind %s even with display text",
    (kind) => {
      const error = new OperationError("forbidden", { userMessage: "secret" });
      Object.defineProperty(error, "kind", { value: kind });
      expect(getErrorMessage(error, "fallback")).toBe("fallback");
    },
  );
  it("returns local validation messages without remote error exceptions", () => {
    expect(validateCommentContent(" ", 100)).toBe("Comment cannot be empty");
    expect(validateDisplayName("<b>x</b>", 100)).toBe("Name contains invalid characters");
    expect(validateCommentContent("ok", 100)).toBeUndefined();
  });
});
