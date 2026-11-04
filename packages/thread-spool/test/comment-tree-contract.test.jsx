import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { createFixtureAdapter } from "../../../apps/consumer/src/adapter";
import { ThreadSpoolProvider } from "@/react/client/context/ThreadSpoolContext";

vi.mock("@icouldbreathe/thread-spool", () => import("@/core/errors"));

const controls = () => ({
  delayMs: 0,
  failNextMutation: false,
  failNextRead: false,
  signedIn: true,
  empty: false,
});

const params = { discussionId: "fixture", sortBy: "newest", page: 1, limit: 10, previewLimit: 3 };

const id = (node) => (node.kind === "comment" ? node.view.comment.id : node.id);

it("bounds roots/previews, counts only roots and keeps every preview child's collection unread", async () => {
  const adapter = createFixtureAdapter(controls());
  expect(typeof adapter.getRootComments).toBe("function");
  const roots = await adapter.getRootComments(params);
  expect(roots.totalRootCount).toBe(24);
  expect(roots.hasNextPage).toBe(true);
  expect(roots.items).toHaveLength(10);
  expect(id(roots.items[0])).toBe("fixture-root-1");
  expect(roots.items[0].replies?.items).toHaveLength(3);
  for (const root of roots.items) {
    expect(root.replies?.items.length).toBeLessThanOrEqual(3);
    expect(root.replies?.items.every((node) => node.replies === null)).toBe(true);
  }
  const zero = await adapter.getRootComments({ ...params, previewLimit: 0 });
  expect(zero.items.every((node) => node.replies === null)).toBe(true);
  const oldest = await adapter.getRootComments({ ...params, sortBy: "oldest" });
  expect(id(oldest.items[0])).toBe("fixture-root-24");
  await expect(adapter.getRootComments({ ...params, sortBy: "unsupported" })).rejects.toThrow();
});

it("reaches every reply with opaque repeated scoped tokens and changing logical limits", async () => {
  const adapter = createFixtureAdapter(controls());
  expect(typeof adapter.getReplies).toBe("function");
  const input = { discussionId: "fixture", parentId: "fixture-root-1", limit: 15 };
  const start = await adapter.getReplies(input);
  expect(start.items).toHaveLength(15);
  expect(start.items.every((node) => node.replies === null)).toBe(true);
  const second = await adapter.getReplies({ ...input, limit: 7, continuation: start.continuation });
  expect(second.items.map(id)).toEqual(
    [16, 17, 18, 19, 20, 21, 22].map((n) => `fixture-reply-${n}`),
  );
  expect(
    await adapter.getReplies({ ...input, limit: 7, continuation: start.continuation }),
  ).toEqual(second);
  const ids = [...start.items, ...second.items].map(id);
  let continuation = second.continuation;
  while (continuation !== null) {
    const slice = await adapter.getReplies({ ...input, continuation });
    ids.push(...slice.items.map(id));
    continuation = slice.continuation;
  }
  expect(ids).toEqual(Array.from({ length: 45 }, (_, i) => `fixture-reply-${i + 1}`));
  await expect(
    adapter.getReplies({ ...input, parentId: "other", continuation: start.continuation }),
  ).rejects.toMatchObject({ code: "invalid-continuation" });
  await expect(
    adapter.getReplies({ ...input, discussionId: "other", continuation: start.continuation }),
  ).rejects.toMatchObject({ code: "invalid-continuation" });
  expect(await adapter.getReplies(input)).toEqual(start);
});

it("supports unknown totals, empty completion, detached snapshots, tombstones and isolated discussions", async () => {
  const state = controls();
  state.omitRootCount = true;
  const adapter = createFixtureAdapter(state);
  expect(typeof adapter.getRootComments).toBe("function");
  const roots = await adapter.getRootComments(params);
  expect(roots.totalRootCount).toBeUndefined();
  expect(roots.hasNextPage).toBe(true);
  await adapter.update({
    commentId: "fixture-root-1",
    draft: { body: { source: { value: "changed", mimeType: "text/plain" } } },
  });
  const first = roots.items[0];
  if (first.kind !== "comment") throw new Error("Expected comment");
  expect(first.view.comment.body.source.value).not.toBe("changed");
  await adapter.delete({ commentId: "fixture-root-1" });
  const tombstone = (await adapter.getRootComments(params)).items[0];
  expect(tombstone.kind).toBe("tombstone");
  await expect(
    adapter.create({
      discussionId: "fixture",
      draft: {
        parentId: "fixture-root-1",
        author: { type: "guest", displayName: "A" },
        body: { source: { value: "no", mimeType: "text/plain" } },
      },
    }),
  ).rejects.toThrow();
  const other = await adapter.getRootComments({ ...params, discussionId: "other" });
  expect(other.items[0].kind).toBe("comment");
  expect(
    await adapter.getReplies({ discussionId: "fixture", parentId: "absent", limit: 15 }),
  ).toEqual({ items: [], continuation: null });
  state.empty = true;
  const empty = await createFixtureAdapter(state).getRootComments(params);
  expect(empty).toMatchObject({ items: [], page: 1, hasNextPage: false });
});

it("forwards cancellable fixture reads and models short or empty progressing slices", async () => {
  const state = controls();
  const adapter = createFixtureAdapter(state);
  expect(typeof adapter.getReplies).toBe("function");
  state.nextReplySize = 0;
  const empty = await adapter.getReplies({
    discussionId: "fixture",
    parentId: "fixture-root-1",
    limit: 15,
  });
  expect(empty.items).toEqual([]);
  expect(empty.continuation).not.toBeNull();
  expect(
    (
      await adapter.getReplies({
        discussionId: "fixture",
        parentId: "fixture-root-1",
        limit: 15,
        continuation: empty.continuation,
      })
    ).items,
  ).toHaveLength(15);
  state.delayMs = 100;
  const controller = new AbortController();
  const read = adapter.getRootComments({ ...params, signal: controller.signal });
  controller.abort();
  await expect(read).rejects.toThrow();
});

// A silently clamped or undefined-resolved size would fail these boundary cases.
describe("provider read/depth configuration", () => {
  const cases = [
    ["commentsPerPage", 0],
    ["replyFetchSize", 0],
    ["replyRevealIncrement", 0],
    ...[
      "commentsPerPage",
      "replyFetchSize",
      "replyRevealIncrement",
      "replyPreviewSize",
      "maxIndentationDepth",
      "maxReplyDepth",
    ].flatMap((key) => [-1, 0.5, NaN, Infinity].map((value) => [key, value])),
  ];

  it.each(cases)("rejects invalid %s=%s", (key, value) => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      render(
        <ThreadSpoolProvider
          adapter={createFixtureAdapter(controls())}
          sessionKey={null}
          config={{ allowAnonymous: true, [key]: value }}
        />,
      ),
    ).toThrow();
    spy.mockRestore();
  });

  it("accepts zero previews/indentation/depth and unlimited structural depth", () => {
    for (const maxReplyDepth of [0, null])
      expect(() =>
        render(
          <ThreadSpoolProvider
            adapter={createFixtureAdapter(controls())}
            sessionKey={null}
            config={{
              allowAnonymous: true,
              replyPreviewSize: 0,
              maxIndentationDepth: 0,
              maxReplyDepth,
            }}
          />,
        ),
      ).not.toThrow();
  });
});
