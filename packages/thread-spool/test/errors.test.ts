import { describe, expect, it } from "vitest";
import {
  AuthError,
  ValidationError,
} from "@/core/errors";
import { handleHttpError } from "@/adapters/fetch/httpErrors";

describe("expected HTTP errors", () => {
  it("maps authentication failures to a non-retryable AuthError", () => {
    expect.assertions(3);
    try {
      handleHttpError(401, { error: "Unauthorized" });
    } catch (error) {
      expect(error).toBeInstanceOf(AuthError);
      expect((error as AuthError).retryable).toBe(false);
      expect((error as AuthError).userFriendlyMessage).toBe(
        "Please sign in to continue."
      );
    }
  });

  it("maps client failures to a non-retryable ValidationError", () => {
    expect.assertions(2);
    try {
      handleHttpError(422, { error: "Invalid input" });
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).retryable).toBe(false);
    }
  });
});
