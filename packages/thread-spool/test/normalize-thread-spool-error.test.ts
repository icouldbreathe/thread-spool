// @vitest-environment node
import { expect, it } from "vitest";
import { ThreadSpoolError } from "@/core/errors";
import { normalizeThreadSpoolError } from "@/transport/httpErrors";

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
