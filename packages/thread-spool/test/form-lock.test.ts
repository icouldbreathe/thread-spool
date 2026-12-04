import { describe, expect, it } from "vitest";
import { lockFor, lockMessage } from "@/react/ui/forms/layout/formLock";

describe("form lock", () => {
  it("leaves a form the reader may use unlocked", () => {
    expect(lockFor(true, true)).toBeUndefined();
    expect(lockFor(true, false)).toBeUndefined();
  });

  it("tells signing out from losing the permission while signed in", () => {
    expect(lockFor(false, false)).toBe("signed-out");
    expect(lockFor(false, true)).toBe("not-permitted");
  });

  it("has a message for every lock", () => {
    for (const lock of ["guests-off", "signed-out", "not-permitted"] as const) {
      expect(lockMessage(lock)).not.toBe("");
    }
  });
});
