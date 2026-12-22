import { describe, expect, it } from "vitest";
import { ThreadSpoolError } from "@/core/errors";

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
