import { describe, expect, it } from "vitest";
import { OperationError } from "@/core/errors";

describe("OperationError", () => {
  it("retains a recognized meaning, optional display text and original diagnostics", () => {
    const cause = new Error("backend detail");
    const error = new OperationError("invalid-input", { userMessage: "Too long", cause });
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe("OperationError");
    expect(error.message).toBe("Operation failed: invalid-input");
    expect(error.kind).toBe("invalid-input");
    expect(error.userMessage).toBe("Too long");
    expect(error.cause).toBe(cause);
    expect(new OperationError("forbidden").userMessage).toBeUndefined();
  });
});
