// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { createLegacyThreadSpoolAdapter } from "@/adapters/fetch";
import { OperationError } from "@/core/errors";

const input = { discussionId: "post-1", sortBy: "newest", page: 1, limit: 10 };

describe("legacy request construction", () => {
  it("rejects a server-relative endpoint before attempting a fetch", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const error = await createLegacyThreadSpoolAdapter()
      .list(input)
      .catch((error) => error);
    expect(error).toBeInstanceOf(TypeError);
    expect(error).not.toBeInstanceOf(OperationError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends the validated request with auth, payload and cancellation signal", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(null, { status: 204 }));
    const controller = new AbortController();
    await createLegacyThreadSpoolAdapter({
      endpoint: "https://example.com/comments",
      getAuthHeaders: () => ({ Authorization: "Bearer test" }),
    }).delete({ commentId: "comment-1", signal: controller.signal });
    const request = fetchSpy.mock.calls[0]?.[0];
    expect(request).toBeInstanceOf(Request);
    if (!(request instanceof Request)) throw new Error("Expected a validated request");
    expect(request.url).toBe("https://example.com/comments");
    expect(request.method).toBe("DELETE");
    expect(request.headers.get("Authorization")).toBe("Bearer test");
    expect(await request.json()).toEqual({ id: "comment-1" });
    controller.abort();
    expect(request.signal.aborted).toBe(true);
  });
});
