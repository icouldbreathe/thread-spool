// @vitest-environment node
import { describe, expect, it } from "vitest";
import { isThreadSpoolErrorCode, ThreadSpoolError, type ThreadSpoolErrorCode } from "@/core/errors";
import { validateCommentContent, validateDisplayName } from "@/core/validation";
import { getErrorMessage } from "@/react/ui/feedback/errorMessages";
import { normalizeThreadSpoolError } from "@/transport/httpErrors";

describe("ThreadSpoolError", () => {
  it("retains a recognized meaning, optional display text and original diagnostics", () => {
    const cause = new Error("backend detail");
    const error = new ThreadSpoolError("invalid-input", { userMessage: "Too long", cause });

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("ThreadSpoolError");
    expect(error.message).toBe("Operation failed: invalid-input");
    expect(error.code).toBe("invalid-input");
    expect(error).not.toHaveProperty("kind");
    expect(error).not.toHaveProperty("type");
    expect(error.userMessage).toBe("Too long");
    expect(error.cause).toBe(cause);
    expect(new ThreadSpoolError("forbidden").userMessage).toBeUndefined();
  });
});

it("recognizes shared operation failure meanings without accepting backend codes", () => {
  for (const value of [
    "unauthenticated",
    "forbidden",
    "invalid-input",
    "not-found",
    "rate-limited",
    "unavailable",
    "invalid-continuation",
  ])
    expect(isThreadSpoolErrorCode(value)).toBe(true);

  for (const value of ["PT403", "constructor", "", null, undefined, 403, {}, ["forbidden"]])
    expect(isThreadSpoolErrorCode(value)).toBe(false);
});

it("maps recognized HTTP failures and explicit no-response status without inspecting causes", () => {
  const cases = [
    [0, "unavailable"],
    [400, "invalid-input"],
    [401, "unauthenticated"],
    [403, "forbidden"],
    [404, "not-found"],
    [422, "invalid-input"],
    [429, "rate-limited"],
    [500, "unavailable"],
    [503, "unavailable"],
    [599, "unavailable"],
  ] as const;

  for (const [status, code] of cases) {
    const cause = { private: "diagnostic" };
    const error = normalizeThreadSpoolError(cause, { status });
    expect(error).toBeInstanceOf(ThreadSpoolError);
    expect(error).toMatchObject({ code, cause });
  }
});

it("prefers an explicit code and preserves existing operation errors unchanged", () => {
  const cause = new Error("backend");
  expect(
    normalizeThreadSpoolError(cause, { code: "invalid-continuation", status: 403 }),
  ).toMatchObject({ code: "invalid-continuation", cause });

  const original = new ThreadSpoolError("not-found", {
    cause,
    userMessage: "Original safe message",
  });

  expect(
    normalizeThreadSpoolError(original, {
      code: "forbidden",
      status: 400,
      userMessage: "Replacement",
    }),
  ).toBe(original);
});

it("preserves unknown Error objects and wraps other unknown causes without classifying them", () => {
  for (const cause of [
    new Error("bug"),
    new TypeError("bad configuration"),
    new DOMException("Cancelled", "AbortError"),
  ])
    expect(normalizeThreadSpoolError(cause)).toBe(cause);

  for (const status of [200, 409, 418, 499, 600, 500.5, NaN, Infinity]) {
    const cause = { message: "private diagnostic" };
    const error = normalizeThreadSpoolError(cause, { status });
    expect(error).not.toBeInstanceOf(ThreadSpoolError);
    expect(error.cause).toBe(cause);
  }
});

it("only includes display text explicitly supplied by the adapter", () => {
  const cause = { message: "private diagnostic", code: "forbidden" };
  expect(normalizeThreadSpoolError(cause, { status: 403 })).not.toHaveProperty(
    "userMessage",
    cause.message,
  );

  expect(normalizeThreadSpoolError(cause)).not.toBeInstanceOf(ThreadSpoolError);
  expect(
    normalizeThreadSpoolError(cause, { status: 403, userMessage: "Safe translated message" }),
  ).toMatchObject({ code: "forbidden", userMessage: "Safe translated message", cause });
});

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
