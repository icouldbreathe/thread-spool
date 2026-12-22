// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { validateThreadSpoolAdapter } from "@/schema";
import type { ThreadSpoolAdapter } from "@/core/types";
import { rootResult, rootComment } from "../fixtures/comments";
import { makeViewer } from "../helpers/viewer";

const rootParams = {
  discussionId: "post-1",
  sortBy: "newest",
  page: 1,
  limit: 10,
  previewLimit: 3,
};

const replyParams = { discussionId: "post-1", parentId: "root-1", limit: 15 };
const viewer = makeViewer({ windowSeconds: 300 });
const page = rootResult([rootComment]);
const slice = { items: [], continuation: null };

function adapterWith(results: { page?: unknown; slice?: unknown; viewer?: unknown } = {}) {
  return {
    getRoots: vi.fn().mockResolvedValue("page" in results ? results.page : page),
    getReplies: vi.fn().mockResolvedValue("slice" in results ? results.slice : slice),
    getViewer: vi.fn().mockResolvedValue("viewer" in results ? results.viewer : viewer),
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

    await expect(adapter.getRoots(rootParams)).resolves.toEqual(page);
    await expect(adapter.getReplies(replyParams)).resolves.toEqual(slice);
    await expect(adapter.getViewer({ discussionId: "post-1", signal })).resolves.toEqual(viewer);
    expect(source.getRoots).toHaveBeenCalledWith(rootParams);
    expect(source.getReplies).toHaveBeenCalledWith(replyParams);
    expect(source.getViewer).toHaveBeenCalledWith({ discussionId: "post-1", signal });
  });

  it("removes unknown fields", async () => {
    const adapter = validateThreadSpoolAdapter(
      adapterWith({ viewer: { ...viewer, secret: "row data" } }),
    );
    await expect(adapter.getViewer({ discussionId: "post-1" })).resolves.toStrictEqual(viewer);
  });

  it.each([
    ["getRoots", (adapter: ThreadSpoolAdapter) => adapter.getRoots(rootParams)],
    ["getReplies", (adapter: ThreadSpoolAdapter) => adapter.getReplies(replyParams)],
    ["getViewer", (adapter: ThreadSpoolAdapter) => adapter.getViewer({ discussionId: "post-1" })],
  ])("rejects a malformed %s result with an ordinary error", async (method, read) => {
    const adapter = validateThreadSpoolAdapter(adapterWith({ page: {}, slice: {}, viewer: {} }));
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

  const body = { source: { value: "Text", mimeType: "text/plain" } };
  const createParams = { discussionId: "post-1", draft: { parentId: null, body } };
  const updateParams = { discussionId: "post-1", commentId: "root-1", draft: { body } };

  it("resolves well-formed writes without unknown fields and forwards their arguments", async () => {
    const source = adapterWith();
    source.create.mockResolvedValue({ comment: { ...rootComment.comment, secret: "row data" } });

    const adapter = validateThreadSpoolAdapter(source);

    await expect(adapter.create(createParams)).resolves.toStrictEqual({
      comment: rootComment.comment,
    });
    await expect(adapter.update(updateParams)).resolves.toStrictEqual({
      comment: rootComment.comment,
    });

    await adapter.delete({ discussionId: "post-1", commentId: "root-1" });
    expect(source.create).toHaveBeenCalledWith(createParams);
    expect(source.update).toHaveBeenCalledWith(updateParams);
    expect(source.delete).toHaveBeenCalledWith({ discussionId: "post-1", commentId: "root-1" });
  });

  it.each([undefined, { id: "root-1" }, { comment: { ...rootComment.comment, author: null } }])(
    "logs a malformed write result %j and passes it on, since the write was saved",
    async (malformed) => {
      const error = vi.spyOn(console, "error").mockImplementation(() => {});
      const source = adapterWith();

      source.create.mockResolvedValue(malformed as never);
      source.update.mockResolvedValue(malformed as never);

      const adapter = validateThreadSpoolAdapter(source);

      await expect(adapter.create(createParams)).resolves.toBe(malformed);
      await expect(adapter.update(updateParams)).resolves.toBe(malformed);
      expect(error).toHaveBeenCalledTimes(2);

      expect(error.mock.calls.map(([message]) => message)).toEqual([
        "ThreadSpool: the adapter's create saved the comment but returned a malformed result.",
        "ThreadSpool: the adapter's update saved the comment but returned a malformed result.",
      ]);

      error.mockRestore();
    },
  );

  it("keeps the methods of a class-based adapter bound to it", async () => {
    class ClassAdapter {
      viewer = viewer;
      getViewer() {
        return Promise.resolve(this.viewer);
      }
    }

    const source = Object.assign(new ClassAdapter(), {
      getRoots: vi.fn(),
      getReplies: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    });

    await expect(
      validateThreadSpoolAdapter(source).getViewer({ discussionId: "post-1" }),
    ).resolves.toEqual(viewer);
  });
});
