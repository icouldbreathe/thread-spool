import assert from "node:assert/strict";
import { test } from "node:test";
import { createFixtureRuntime } from "../src/fixture/runtime.ts";

// Fixture behavior: writes, viewer configuration, failure simulation, journal
// and lifecycle. Read/pagination contract assertions live in
// adapter-contract.test.mjs.

const list = { discussionId: "fixture", sortBy: "newest", page: 1, limit: 2, previewLimit: 3 };
const replies = { discussionId: "fixture", parentId: "fixture-root-1", limit: 2 };
const draft = {
  parentId: null,
  author: { type: "guest", displayName: "Browser user" },
  body: { source: { value: "<script>text</script>", mimeType: "text/plain" } },
};
const id = (node) => (node.kind === "comment" ? node.view.comment.id : node.id);
function fixture(t, options = {}) {
  const runtime = createFixtureRuntime({ delayMs: 0, ...options });
  t.after(() => runtime.dispose());
  return runtime;
}

test("writes escape HTML, detach snapshots, preserve tombstones and reset in a new runtime", async (t) => {
  const { adapter } = fixture(t, { now: () => Date.parse("2026-11-04T10:00:00Z") });
  const roots = await adapter.getRootComments(list);
  const created = await adapter.create({
    discussionId: "fixture",
    draft: { ...draft, parentId: "fixture-root-1" },
  });
  assert.equal(created.comment.author.displayName, "Browser user");
  assert.match(created.comment.body.rendered.value, /&lt;script&gt;/);
  assert.equal((await adapter.getRootComments(list)).items[0].view.directReplyCount, 46);
  const updated = await adapter.update({
    commentId: created.comment.id,
    draft: { body: { source: { value: "Updated", mimeType: "text/plain" } } },
  });
  assert.equal(updated.comment.body.source.value, "Updated");
  assert.equal(updated.comment.timestamps.updatedAt, "2026-11-04T10:00:00.000Z");
  assert.equal(created.comment.body.source.value, "<script>text</script>");
  assert.equal(roots.items[0].view.directReplyCount, 45);
  await adapter.delete({ commentId: created.comment.id });
  await adapter.delete({ commentId: "fixture-root-1" });
  assert.equal((await adapter.getRootComments(list)).items[0].kind, "tombstone");
  await assert.rejects(
    adapter.create({ discussionId: "fixture", draft: { ...draft, parentId: "fixture-root-1" } }),
    { code: "invalid-input" },
  );
  assert.equal(id((await fixture(t).adapter.getRootComments(list)).items[0]), "fixture-root-1");
});

test("zero and small datasets never create missing parents", async (t) => {
  for (const rootCount of [0, 1, 2]) {
    const { adapter } = fixture(t, { seed: { rootCount, replyCount: 0, nestedDepth: 5 } });
    const page = await adapter.getRootComments({ ...list, limit: 10 });
    assert.equal(page.items.length, rootCount);
    assert.equal(page.hasNextPage, false);
    assert(page.items.every((node) => node.kind === "comment" && node.view.directReplyCount === 0));
    assert.deepEqual(await adapter.getReplies(replies), { items: [], continuation: null });
  }
  const { adapter } = fixture(t, {
    seed: { nestedDepth: 0, mixedAuthors: false, deletedParent: false },
  });
  const page = await adapter.getRootComments({ ...list, limit: 24 });
  assert(
    page.items.every(
      (node) => node.kind === "comment" && node.view.comment.author.identity?.id === "alice",
    ),
  );
  assert.deepEqual(await adapter.getReplies({ ...replies, parentId: "fixture-reply-1" }), {
    items: [],
    continuation: null,
  });
});

test("viewer and root totals can change without discarding writes", async (t) => {
  const runtime = fixture(t);
  await runtime.adapter.create({ discussionId: "fixture", draft });
  runtime.configure({ viewer: "guest", includeRootTotal: false });
  const guest = await runtime.adapter.getViewerCommentPolicy();
  assert.equal(guest.identity, null);
  assert.equal(guest.canModerate, false);
  const roots = await runtime.adapter.getRootComments(list);
  assert.equal(roots.totalRootCount, undefined);
  assert.equal(roots.items[0].view.comment.body.source.value, "<script>text</script>");
  runtime.configure({ viewer: "alice" });
  const alice = await runtime.adapter.getViewerCommentPolicy();
  assert.equal(alice.identity.id, "alice");
  assert.equal(alice.canModerate, true);
});

test("created IDs and writes have an unambiguous owner across discussions", async (t) => {
  const { adapter } = fixture(t);
  const a = await adapter.create({ discussionId: "A", draft });
  const b = await adapter.create({ discussionId: "B", draft });
  assert.notEqual(a.comment.id, b.comment.id);
  await adapter.update({
    commentId: b.comment.id,
    draft: { body: { source: { value: "Edited B", mimeType: "text/plain" } } },
  });
  assert.equal(
    (await adapter.getRootComments({ ...list, discussionId: "A" })).items[0].view.comment.body
      .source.value,
    "<script>text</script>",
  );
  assert.equal(
    (await adapter.getRootComments({ ...list, discussionId: "B" })).items[0].view.comment.body
      .source.value,
    "Edited B",
  );
  await adapter.delete({ commentId: b.comment.id });
  assert.equal((await adapter.getRootComments({ ...list, discussionId: "A" })).totalRootCount, 25);
  assert.equal((await adapter.getRootComments({ ...list, discussionId: "B" })).totalRootCount, 24);
});

test("failures target a single invocation and can be replaced or cleared", async (t) => {
  const runtime = fixture(t);
  runtime.armFailure({ target: "create", kind: "default" });
  await runtime.adapter.getRootComments(list);
  assert.equal(runtime.getSnapshot().armedFailure.target, "create");
  await assert.rejects(
    runtime.adapter.create({ discussionId: "fixture", draft }),
    (error) => error.code === "invalid-input" && error.userMessage === undefined,
  );
  assert.equal(runtime.getSnapshot().armedFailure, null);
  await runtime.adapter.create({ discussionId: "fixture", draft });
  runtime.armFailure({ target: "getRootComments", kind: "default" });
  runtime.armFailure({ target: "getViewerCommentPolicy", kind: "unavailable" });
  await runtime.adapter.getRootComments(list);
  await assert.rejects(runtime.adapter.getViewerCommentPolicy(), { code: "unavailable" });
  runtime.armFailure({ target: "getRootComments", kind: "default" });
  runtime.armFailure(null);
  await runtime.adapter.getRootComments(list);
});

test("continuation failure leaves initial reply reads alone", async (t) => {
  const runtime = fixture(t);
  runtime.armFailure({ target: "continuation", kind: "default" });
  const start = await runtime.adapter.getReplies(replies);
  await assert.rejects(
    runtime.adapter.getReplies({ ...replies, continuation: start.continuation }),
    { code: "invalid-continuation" },
  );
  assert.equal(
    (await runtime.adapter.getReplies({ ...replies, continuation: start.continuation })).items
      .length,
    2,
  );
});

test("a failed or cancelled reply-size limit remains available for the next read", async (t) => {
  const runtime = fixture(t);
  runtime.limitNextReply(0);
  runtime.armFailure({ target: "getReplies", kind: "default" });
  await assert.rejects(runtime.adapter.getReplies(replies));
  assert.deepEqual((await runtime.adapter.getReplies(replies)).items, []);

  runtime.limitNextReply(0);
  const controller = new AbortController();
  const pending = runtime.adapter.getReplies({ ...replies, signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
  assert.deepEqual((await runtime.adapter.getReplies(replies)).items, []);

  runtime.limitNextReply(0);
  runtime.armFailure({ target: "getReplies", kind: "default" });
  await assert.rejects(runtime.adapter.getReplies(replies));
  runtime.limitNextReply(2);
  assert.equal((await runtime.adapter.getReplies(replies)).items.length, 2);
});

test("cancelling an older reply read does not restore a limit superseded by a completed read", async (t) => {
  const runtime = fixture(t, { delayMs: 60_000 });
  const controller = new AbortController();
  runtime.limitNextReply(0);
  const pending = runtime.adapter.getReplies({ ...replies, signal: controller.signal });
  const cancelled = assert.rejects(pending, { name: "AbortError" });

  runtime.configure({ delayMs: 0 });
  runtime.limitNextReply(1);
  assert.equal((await runtime.adapter.getReplies(replies)).items.length, 1);
  controller.abort();
  await cancelled;

  assert.equal((await runtime.adapter.getReplies(replies)).items.length, 2);
});

test("invocation order captures latency and consumes failure before concurrent calls finish", async (t) => {
  const runtime = fixture(t, { delayMs: 20 });
  runtime.armFailure({ target: "getRootComments", kind: "default" });
  const first = runtime.adapter.getRootComments(list);
  runtime.configure({ delayMs: 0 });
  const second = runtime.adapter.getRootComments(list);
  const firstResult = assert.rejects(first, /Fixture read failed/);
  assert.equal((await second).items.length, 2);
  assert.equal(runtime.getSnapshot().requests[0].status, "pending");
  await firstResult;
  assert.equal(runtime.getSnapshot().requests[0].status, "error");
});

test("cancellation preserves its reason, consumes matching failure and commits no write", async (t) => {
  const runtime = fixture(t, { delayMs: 100 });
  const controller = new AbortController();
  const reason = new Error("caller cancelled");
  runtime.armFailure({ target: "create", kind: "default" });
  const pending = runtime.adapter.create({
    discussionId: "fixture",
    draft,
    signal: controller.signal,
  });
  controller.abort(reason);
  await assert.rejects(pending, (error) => error === reason);
  assert.equal(runtime.getSnapshot().armedFailure, null);
  runtime.configure({ delayMs: 0 });
  assert.equal((await runtime.adapter.getRootComments(list)).totalRootCount, 24);
  await assert.rejects(
    runtime.adapter.create({ discussionId: "fixture", draft, signal: controller.signal }),
    (error) => error === reason,
  );
  assert.equal(runtime.getSnapshot().requests[0].status, "cancelled");
});

test("journal snapshots are stable, detached, bounded and independently clearable", async (t) => {
  const events = [];
  const runtime = fixture(t, { onEvent: (event) => events.push(event) });
  const initial = runtime.getSnapshot();
  assert.equal(runtime.getSnapshot(), initial);
  await runtime.adapter.getRootComments(list);
  assert.equal(initial.requests.length, 0);
  assert.deepEqual(
    events.map((event) => event.type),
    ["start", "success"],
  );
  assert.equal(events[0].request.status, "pending");
  assert.equal(events[1].request.status, "success");
  assert.equal(events[0].request.args.page, 1);
  assert.equal(events[0].request.args.signal, undefined);
  const seen = [];
  const unsubscribe = runtime.subscribe(() => seen.push(runtime.getSnapshot()));
  runtime.armFailure({ target: "delete", kind: "default" });
  assert.equal(seen.length, 1);
  unsubscribe();
  runtime.armFailure(null);
  assert.equal(seen.length, 1);
  await Promise.all(Array.from({ length: 200 }, () => runtime.adapter.getViewerCommentPolicy()));
  assert.equal(runtime.getSnapshot().requests.length, 200);
  runtime.clearJournal();
  assert.equal(runtime.getSnapshot().requests.length, 0);
  assert.equal((await runtime.adapter.getRootComments(list)).totalRootCount, 24);
});

test("disposing isolates pending work and disconnects observation", async (t) => {
  const events = [];
  const runtime = fixture(t, { delayMs: 100, onEvent: (event) => events.push(event) });
  const pending = runtime.adapter.create({ discussionId: "fixture", draft });
  assert.equal(events.length, 1);
  runtime.dispose();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(events.length, 1);
  await assert.rejects(runtime.adapter.getRootComments(list), { name: "AbortError" });
  assert.equal((await fixture(t).adapter.getRootComments(list)).totalRootCount, 24);
});

test("disposing an unused runtime rejects later calls", async (t) => {
  const runtime = fixture(t);
  runtime.dispose();
  await assert.rejects(runtime.adapter.getRootComments(list), { name: "AbortError" });
});

test("observer failures cannot change operation outcomes", async (t) => {
  const runtime = fixture(t, {
    onEvent() {
      throw new Error("Broken observer");
    },
  });
  const created = await runtime.adapter.create({ discussionId: "fixture", draft });
  assert.ok(created.comment.id);
  runtime.armFailure({ target: "getRootComments", kind: "unavailable" });
  await assert.rejects(runtime.adapter.getRootComments(list), { code: "unavailable" });
  assert.deepEqual(
    runtime.getSnapshot().requests.map((entry) => entry.status),
    ["success", "error"],
  );
});

test("deleted-parent samples only tombstone the third root when it exists", async (t) => {
  for (const rootCount of [0, 1, 2, 3]) {
    const { adapter } = fixture(t, { seed: { rootCount, replyCount: 1, nestedDepth: 3 } });
    const page = await adapter.getRootComments({ ...list, limit: 24 });
    assert.deepEqual(
      page.items.map((node) => node.kind),
      rootCount === 3 ? ["comment", "comment", "tombstone"] : Array(rootCount).fill("comment"),
    );
    if (rootCount === 0) continue;
    const direct = await adapter.getReplies(replies);
    assert.equal(direct.items[0].kind, "comment", `${rootCount} roots: direct reply stays intact`);
    let parentId = "fixture-reply-1";
    for (let depth = 1; depth <= 3; depth++) {
      const nested = await adapter.getReplies({ ...replies, parentId });
      assert.equal(
        nested.items[0].kind,
        "comment",
        `${rootCount} roots: nested reply ${depth} stays intact`,
      );
      parentId = id(nested.items[0]);
    }
    if (rootCount === 3) {
      const orphan = await adapter.getReplies({ ...replies, parentId: "fixture-root-3" });
      assert.equal(id(orphan.items[0]), "fixture-orphan-1");
    }
  }
});

test("failure kinds expose built-in codes, optional messages and unknown errors", async (t) => {
  const runtime = fixture(t);
  for (const kind of [
    "default",
    "unauthenticated",
    "forbidden",
    "invalid-input",
    "not-found",
    "rate-limited",
    "invalid-continuation",
    "unavailable",
  ]) {
    runtime.armFailure({ target: "create", kind });
    await assert.rejects(runtime.adapter.create({ discussionId: "fixture", draft }), (error) => {
      assert.equal(error.code, kind === "default" ? "invalid-input" : kind);
      assert.equal(error.userMessage, undefined);
      return true;
    });
  }
  runtime.armFailure({
    target: "create",
    kind: "invalid-input",
    userMessage: "Choose a different name.",
  });
  await assert.rejects(runtime.adapter.create({ discussionId: "fixture", draft }), {
    code: "invalid-input",
    userMessage: "Choose a different name.",
  });
  runtime.armFailure({ target: "create", kind: "unknown" });
  await assert.rejects(
    runtime.adapter.create({ discussionId: "fixture", draft }),
    (error) => error instanceof Error && error.code === undefined,
  );
});

test("held requests remain pending and support cancellation", async (t) => {
  const runtime = fixture(t, { holdRequests: true });
  const controller = new AbortController();
  const result = runtime.adapter.create({
    discussionId: "fixture",
    draft,
    signal: controller.signal,
  });
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.equal(runtime.getSnapshot().requests[0].status, "pending");
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.equal(runtime.getSnapshot().requests[0].status, "cancelled");
});
