import { describe, expect, it } from "vitest";
import { ThreadSpoolError, type ThreadSpoolErrorCode } from "@/core/errors";
import { getErrorMessage } from "@/react/ui/feedback/errorMessages";
import { validateCommentContent, validateDisplayName } from "@/core/validation";

describe("UI failure messages", () => {
  it.each<[ThreadSpoolErrorCode, string]>([
    ["unauthenticated", "Please sign in to continue."],
    ["forbidden", "You don’t have permission to do that."],
    ["invalid-input", "Check your input and try again."],
    ["not-found", "The requested comment or discussion couldn’t be found."],
    ["rate-limited", "Too many requests. Please wait before trying again."],
    ["unavailable", "We couldn’t confirm that the request completed."],
  ])("displays understood %s failures independently of caller context", (code, message) => {
    const error = new ThreadSpoolError(code, { cause: new Error("private") });
    expect(getErrorMessage(error, "load fallback")).toBe(message);
    expect(getErrorMessage(error, "write fallback")).toBe(message);

    expect(
      getErrorMessage(
        new ThreadSpoolError(code, { userMessage: "  Translated detail  " }),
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
    { code: "forbidden", userMessage: "secret" },
  ])("hides unknown diagnostics %s", (error) => {
    expect(getErrorMessage(error, "load fallback")).toBe("load fallback");
    expect(getErrorMessage(error, "write fallback")).toBe("write fallback");
  });

  it.each(["database", "toString", "__proto__"])(
    "rejects unsupported runtime code %s even with display text",
    (code) => {
      const error = new ThreadSpoolError("forbidden", { userMessage: "secret" });
      Object.defineProperty(error, "code", { value: code });
      expect(getErrorMessage(error, "fallback")).toBe("fallback");
    },
  );

  it("returns local validation messages without remote error exceptions", () => {
    expect(validateCommentContent(" ", 100)).toBe("Comment cannot be empty");
    expect(validateDisplayName("<b>x</b>", 100)).toBe("Name contains invalid characters");
    expect(validateCommentContent("ok", 100)).toBeUndefined();
  });
});
