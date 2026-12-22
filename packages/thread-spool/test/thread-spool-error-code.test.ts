// @vitest-environment node
import { expect, it } from "vitest";
import { isThreadSpoolErrorCode } from "@/core/errors";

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
