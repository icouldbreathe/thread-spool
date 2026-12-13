// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { validateThreadSpoolAdapter } from "@/schema";
import type { ThreadSpoolAdapter } from "@/core/types";
import { rootResult, rootComment } from "./fixtures/comments";

const rootParams = {
  discussionId: "post-1",
  sortBy: "newest",
  page: 1,
  limit: 10,
  previewLimit: 3,
};
const replyParams = { discussionId: "post-1", parentId: "root-1", limit: 15 };
const policy = { viewerId: null, canModerate: false, editWindowSeconds: 300 };
const page = rootResult([rootComment]);
const slice = { items: [], continuation: null };

function adapterWith(results: { page?: unknown; slice?: unknown; policy?: unknown } = {}) {
  return {
    getRootComments: vi.fn().mockResolvedValue("page" in results ? results.page : page),
    getReplies: vi.fn().mockResolvedValue("slice" in results ? results.slice : slice),
    getViewerCommentPolicy: vi
      .fn()
      .mockResolvedValue("policy" in results ? results.policy : policy),
    create: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
    update: vi.fn().mockResolvedValue({ comment: rootComment.comment }),
    delete: vi.fn().mockResolvedValue(undefined),
  } satisfies ThreadSpoolAdapter;
}

describe("validated adapter", () => {
  it("resolves well-formed reads and forwards their arguments", async () => {
    const source = adapterWith();
    const adapter = validateThreadSpoolAdapter(source);
    const { signal } = new AbortController();

    await expect(adapter.getRootComments(rootParams)).resolves.toEqual(page);
    await expect(adapter.getReplies(replyParams)).resolves.toEqual(slice);
    await expect(adapter.getViewerCommentPolicy(signal)).resolves.toEqual(policy);
    expect(source.getRootComments).toHaveBeenCalledWith(rootParams);
    expect(source.getReplies).toHaveBeenCalledWith(replyParams);
    expect(source.getViewerCommentPolicy).toHaveBeenCalledWith(signal);
  });

  it("removes unknown fields", async () => {
    const adapter = validateThreadSpoolAdapter(
      adapterWith({ policy: { ...policy, secret: "row data" } }),
    );
    await expect(adapter.getViewerCommentPolicy()).resolves.toStrictEqual(policy);
  });

  it.each([
    ["getRootComments", (adapter: ThreadSpoolAdapter) => adapter.getRootComments(rootParams)],
    ["getReplies", (adapter: ThreadSpoolAdapter) => adapter.getReplies(replyParams)],
    ["getViewerCommentPolicy", (adapter: ThreadSpoolAdapter) => adapter.getViewerCommentPolicy()],
  ])("rejects a malformed %s result with an ordinary error", async (method, read) => {
    const adapter = validateThreadSpoolAdapter(adapterWith({ page: {}, slice: {}, policy: {} }));
    const error: unknown = await read(adapter).catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).name).toBe("Error");
    expect((error as Error).message).toBe(`The adapter's ${method} returned a malformed result`);
    expect((error as Error).cause).toHaveProperty("issues");
  });

  it("leaves a failed read as the adapter's own error", async () => {
    const failure = new Error("offline");
    const source = adapterWith();
    source.getReplies.mockRejectedValue(failure);
    await expect(validateThreadSpoolAdapter(source).getReplies(replyParams)).rejects.toBe(failure);
  });

  it("passes writes through unchecked", async () => {
    const source = adapterWith();
    source.create.mockResolvedValue(undefined);
    const adapter = validateThreadSpoolAdapter(source);
    const body = { source: { value: "Text", mimeType: "text/plain" } };
    const draft = { parentId: null, author: { type: "authenticated" as const }, body };

    await expect(adapter.create({ discussionId: "post-1", draft })).resolves.toBeUndefined();
    await adapter.update({ discussionId: "post-1", commentId: "root-1", draft: { body } });
    await adapter.delete({ discussionId: "post-1", commentId: "root-1" });
    expect(source.create).toHaveBeenCalledWith({ discussionId: "post-1", draft });
    expect(source.update).toHaveBeenCalledWith({
      discussionId: "post-1",
      commentId: "root-1",
      draft: { body },
    });
    expect(source.delete).toHaveBeenCalledWith({ discussionId: "post-1", commentId: "root-1" });
  });

  it("keeps the methods of a class-based adapter bound to it", async () => {
    class ClassAdapter {
      policy = policy;
      getViewerCommentPolicy() {
        return Promise.resolve(this.policy);
      }
    }
    const source = Object.assign(new ClassAdapter(), {
      getRootComments: vi.fn(),
      getReplies: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    });
    await expect(validateThreadSpoolAdapter(source).getViewerCommentPolicy()).resolves.toEqual(
      policy,
    );
  });
});
