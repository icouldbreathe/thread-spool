import assert from "node:assert/strict";
import { test } from "node:test";
import { createFixtureRuntime } from "../src/fixture/runtime.ts";

// Adapter-read contract for the fixture: bounds, continuations, totals,
// cancellation and slices. Fixture-specific write/failure/lifecycle behavior
// lives in adapter.test.mjs.

const params = { discussionId: "fixture", sortBy: "newest", page: 1, limit: 10, previewLimit: 3 };
const id = (node) => (node.kind === "comment" ? node.view.comment.id : node.id);
function fixture(t, options = {}) {
  const runtime = createFixtureRuntime({ delayMs: 0, ...options });
  t.after(() => runtime.dispose());
  return runtime;
}

test("bounds roots/previews, counts only roots and keeps every preview child's collection unread", async (t) => {
  const { adapter } = fixture(t);
  const roots = await adapter.getRootComments(params);
  assert.equal(roots.totalRootCount, 24);
  assert.equal(roots.hasNextPage, true);
  assert.equal(roots.items.length, 10);
  assert.equal(id(roots.items[0]), "fixture-root-1");
  assert.equal(roots.items[0].view.directReplyCount, 45);
  assert.equal(roots.items[0].replies.items.length, 3);
  for (const root of roots.items) {
    assert(root.replies.items.length <= 3);
    assert(root.replies.items.every((node) => node.replies === null));
  }
  const zero = await adapter.getRootComments({ ...params, previewLimit: 0 });
  assert(zero.items.every((node) => node.replies === null));
  const oldest = await adapter.getRootComments({ ...params, sortBy: "oldest" });
  assert.equal(id(oldest.items[0]), "fixture-root-24");
  await assert.rejects(adapter.getRootComments({ ...params, sortBy: "unsupported" }));
});

test("reaches every reply with opaque repeated scoped tokens and changing logical limits", async (t) => {
  const { adapter } = fixture(t);
  const input = { discussionId: "fixture", parentId: "fixture-root-1", limit: 15 };
  const start = await adapter.getReplies(input);
  assert.equal(start.items.length, 15);
  assert(start.items.every((node) => node.replies === null));
  const second = await adapter.getReplies({ ...input, limit: 7, continuation: start.continuation });
  assert.deepEqual(
    second.items.map(id),
    [16, 17, 18, 19, 20, 21, 22].map((n) => `fixture-reply-${n}`),
  );
  assert.deepEqual(
    await adapter.getReplies({ ...input, limit: 7, continuation: start.continuation }),
    second,
  );
  const ids = [...start.items, ...second.items].map(id);
  let continuation = second.continuation;
  while (continuation !== null) {
    const slice = await adapter.getReplies({ ...input, continuation });
    ids.push(...slice.items.map(id));
    continuation = slice.continuation;
  }
  assert.deepEqual(
    ids,
    Array.from({ length: 45 }, (_, i) => `fixture-reply-${i + 1}`),
  );
  await assert.rejects(
    adapter.getReplies({ ...input, parentId: "other", continuation: start.continuation }),
    { code: "invalid-continuation" },
  );
  await assert.rejects(
    adapter.getReplies({ ...input, discussionId: "other", continuation: start.continuation }),
    { code: "invalid-continuation" },
  );
  assert.deepEqual(await adapter.getReplies(input), start);
});

test("supports unknown totals, empty completion, detached snapshots, tombstones and isolated discussions", async (t) => {
  const { adapter } = fixture(t, { includeRootTotal: false });
  const roots = await adapter.getRootComments(params);
  assert.equal(roots.totalRootCount, undefined);
  assert.equal(roots.hasNextPage, true);
  await adapter.update({
    commentId: "fixture-root-1",
    draft: { body: { source: { value: "changed", mimeType: "text/plain" } } },
  });
  const first = roots.items[0];
  assert.equal(first.kind, "comment");
  assert.notEqual(first.view.comment.body.source.value, "changed");
  await adapter.delete({ commentId: "fixture-root-1" });
  assert.equal((await adapter.getRootComments(params)).items[0].kind, "tombstone");
  await assert.rejects(
    adapter.create({
      discussionId: "fixture",
      draft: {
        parentId: "fixture-root-1",
        author: { type: "guest", displayName: "A" },
        body: { source: { value: "no", mimeType: "text/plain" } },
      },
    }),
  );
  assert.equal(
    (await adapter.getRootComments({ ...params, discussionId: "other" })).items[0].kind,
    "comment",
  );
  assert.deepEqual(
    await adapter.getReplies({ discussionId: "fixture", parentId: "absent", limit: 15 }),
    { items: [], continuation: null },
  );
  const empty = await fixture(t, { seed: { rootCount: 0 } }).adapter.getRootComments(params);
  assert.deepEqual(empty, { items: [], page: 1, totalRootCount: 0, hasNextPage: false });
});

test("forwards cancellable fixture reads and models short or empty progressing slices", async (t) => {
  const runtime = fixture(t);
  const { adapter } = runtime;
  runtime.limitNextReply(0);
  assert.equal((await adapter.getRootComments(params)).items[0].replies.items.length, 3);
  const empty = await adapter.getReplies({
    discussionId: "fixture",
    parentId: "fixture-root-1",
    limit: 15,
  });
  assert.deepEqual(empty.items, []);
  assert.notEqual(empty.continuation, null);
  assert.equal(
    (
      await adapter.getReplies({
        discussionId: "fixture",
        parentId: "fixture-root-1",
        limit: 15,
        continuation: empty.continuation,
      })
    ).items.length,
    15,
  );
  runtime.limitNextReply(2);
  assert.equal(
    (
      await adapter.getReplies({
        discussionId: "fixture",
        parentId: "fixture-root-1",
        limit: 15,
      })
    ).items.length,
    2,
  );
  runtime.configure({ delayMs: 100 });
  const controller = new AbortController();
  const read = adapter.getRootComments({ ...params, signal: controller.signal });
  controller.abort();
  await assert.rejects(read, { name: "AbortError" });
});
