import assert from "node:assert/strict";
import { test } from "node:test";
import { createFixtureRuntime } from "../src/fixture/runtime.ts";

// Fixture behavior: writes, viewer configuration, failure simulation, request
// events and lifecycle. Read/pagination contract assertions live in
// adapter-contract.test.mjs.

const list = { discussionId: "fixture", sortBy: "newest", page: 1, limit: 2, previewLimit: 3 };
const replies = { discussionId: "fixture", parentId: "fixture-root-1", limit: 2 };
const draft = {
  parentId: null,
  guestName: "Browser user",
  body: { source: { value: "<script>text</script>", mimeType: "text/plain" } },
};
const id = (node) => (node.kind === "comment" ? node.view.comment.id : node.view.tombstone.id);
// Moves on every read, so a write is always newer than the seed. The real clock can stamp both in
// the same millisecond, and the seeded comment then stays first.
function tickingClock() {
  let time = Date.parse("2026-11-04T10:00:00Z");
  return () => ++time;
}
function fixture(t, options = {}) {
  const runtime = createFixtureRuntime({ delayMs: 0, now: tickingClock(), ...options });
  t.after(() => runtime.dispose());
  return runtime;
}

test("creates a guest comment from the draft's name, and refuses one with no name", async (t) => {
  const runtime = fixture(t, { viewer: "guest" });
  const { comment } = await runtime.adapter.create({ discussionId: "fixture", draft });
  assert.deepEqual(comment.author, { kind: "guest", displayName: "Browser user" });
  await assert.rejects(
    runtime.adapter.create({ discussionId: "fixture", draft: { ...draft, guestName: undefined } }),
    { code: "invalid-input" },
  );
  runtime.configure({ viewer: "morgan" });
  const moderated = await runtime.adapter.create({ discussionId: "fixture", draft });
  assert.equal(moderated.comment.author.id, "morgan");
});

test("writes escape HTML, detach snapshots, preserve tombstones and reset in a new runtime", async (t) => {
  const { adapter } = fixture(t, { now: () => Date.parse("2026-11-04T10:00:00Z") });
  const roots = await adapter.getRootComments(list);
  const created = await adapter.create({
    discussionId: "fixture",
    draft: { ...draft, parentId: "fixture-root-1" },
  });
  assert.equal(created.comment.parentId, "fixture-root-1");
  assert.equal((await adapter.getRootComments(list)).items[0].view.directReplyCount, 46);
  const readCreated = async () => {
    let continuation;
    do {
      const slice = await adapter.getReplies({ ...replies, continuation, limit: 50 });
      const node = slice.items.find((item) => id(item) === created.comment.id);
      if (node) return node.view.comment;
      continuation = slice.continuation;
    } while (continuation !== null);
    assert.fail("the created reply is not among its parent's replies");
  };
  const saved = await readCreated();
  assert.deepEqual(created.comment, saved);
  // The backend takes the author from the session; the signed-in viewer ignores the guest name.
  assert.equal(saved.author.id, "alice");
  assert.match(saved.body.rendered.value, /&lt;script&gt;/);
  const result = await adapter.update({
    commentId: created.comment.id,
    draft: { body: { source: { value: "Updated", mimeType: "text/plain" } } },
  });
  const updated = await readCreated();
  assert.deepEqual(result.comment, updated);
  assert.equal(updated.body.source.value, "Updated");
  assert.equal(updated.timestamps.updatedAt, "2026-11-04T10:00:00.000Z");
  assert.equal(saved.body.source.value, "<script>text</script>");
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
    page.items.every((node) => node.kind === "comment" && node.view.comment.author.id === "alice"),
  );
  assert.deepEqual(await adapter.getReplies({ ...replies, parentId: "fixture-reply-1" }), {
    items: [],
    continuation: null,
  });
});

test("the first root is the prose sample unless the seed asks for a plain one", async (t) => {
  const body = async (seed) => {
    const { adapter } = fixture(t, { seed });
    const page = await adapter.getRootComments(list);
    return page.items[0].view.comment.body.rendered.value;
  };
  assert.match(await body({}), /<ul>/);
  assert.equal(
    await body({ plainRoot: true }),
    "<p>Fixture comment 1. Test reply, edit, delete and pagination.</p>",
  );
});

test("viewer and root totals can change without discarding writes", async (t) => {
  const runtime = fixture(t);
  await runtime.adapter.create({ discussionId: "fixture", draft });
  runtime.configure({ viewer: "guest", includeRootTotal: false });
  const guest = await runtime.adapter.getViewer({ discussionId: "fixture" });
  assert.equal(guest.id, null);
  assert.equal(guest.permissions.canEditAny, false);
  assert.equal(guest.permissions.canReply, true);
  const roots = await runtime.adapter.getRootComments(list);
  assert.equal(roots.totalRootCount, undefined);
  assert.equal(roots.items[0].view.comment.body.source.value, "<script>text</script>");
  runtime.configure({ viewer: "alice" });
  const alice = await runtime.adapter.getViewer({ discussionId: "fixture" });
  assert.equal(alice.id, "alice");
  assert.equal(alice.permissions.canEditOwn, true);
  assert.equal(alice.permissions.canDeleteOwn, true);
  assert.equal(alice.permissions.canEditAny, false);
  assert.equal(alice.permissions.canDeleteAny, false);
  runtime.configure({ viewer: "morgan" });
  const morgan = await runtime.adapter.getViewer({ discussionId: "fixture" });
  assert.equal(morgan.id, "morgan");
  assert.equal(morgan.permissions.canEditAny, true);
  assert.equal(morgan.permissions.canDeleteAny, true);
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

test("an initial failure targets a single invocation", async (t) => {
  const runtime = fixture(t, { initialFailure: { target: "create", kind: "default" } });
  await runtime.adapter.getRootComments(list);
  await assert.rejects(
    runtime.adapter.create({ discussionId: "fixture", draft }),
    (error) => error.code === "invalid-input" && error.userMessage === undefined,
  );
  await runtime.adapter.create({ discussionId: "fixture", draft });
});

test("continuation failure leaves initial reply reads alone", async (t) => {
  const runtime = fixture(t, { initialFailure: { target: "continuation", kind: "default" } });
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

test("invocation order captures latency and takes the failure before concurrent calls finish", async (t) => {
  const events = [];
  const runtime = fixture(t, {
    delayMs: 20,
    initialFailure: { target: "getRootComments", kind: "default" },
    onEvent: (event) => events.push(event),
  });
  const first = runtime.adapter.getRootComments(list);
  runtime.configure({ delayMs: 0 });
  const second = runtime.adapter.getRootComments(list);
  const firstResult = assert.rejects(first, /Fixture read failed/);
  assert.equal((await second).items.length, 2);
  assert.equal(
    events.some((event) => event.type === "error"),
    false,
  );
  await firstResult;
  assert.deepEqual(
    events.filter((event) => event.type !== "start").map((event) => [event.request.id, event.type]),
    [
      [2, "success"],
      [1, "error"],
    ],
  );
});

test("cancellation preserves its reason, hands the failure back and commits no write", async (t) => {
  const events = [];
  const runtime = fixture(t, {
    delayMs: 100,
    initialFailure: { target: "create", kind: "default" },
    onEvent: (event) => events.push(event),
  });
  const controller = new AbortController();
  const reason = new Error("caller cancelled");
  const pending = runtime.adapter.create({
    discussionId: "fixture",
    draft,
    signal: controller.signal,
  });
  controller.abort(reason);
  await assert.rejects(pending, (error) => error === reason);
  runtime.configure({ delayMs: 0 });
  assert.equal((await runtime.adapter.getRootComments(list)).totalRootCount, 24);
  // The cancelled request handed the failure back: the next write fails, then one succeeds.
  await assert.rejects(runtime.adapter.create({ discussionId: "fixture", draft }), {
    code: "invalid-input",
  });
  assert.equal((await runtime.adapter.getRootComments(list)).totalRootCount, 24);
  assert.ok((await runtime.adapter.create({ discussionId: "fixture", draft })).comment.id);
  await assert.rejects(
    runtime.adapter.create({ discussionId: "fixture", draft, signal: controller.signal }),
    (error) => error === reason,
  );
  assert.equal(events[1].type, "cancelled");
});

test("request events are detached clones of each call", async (t) => {
  const events = [];
  const runtime = fixture(t, { onEvent: (event) => events.push(event) });
  await runtime.adapter.getRootComments(list);
  assert.deepEqual(
    events.map((event) => event.type),
    ["start", "success"],
  );
  assert.equal(events[0].request.status, "pending");
  assert.equal(events[1].request.status, "success");
  assert.equal(events[0].request.args.page, 1);
  assert.equal(events[0].request.args.signal, undefined);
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
    initialFailure: { target: "getRootComments", kind: "unavailable" },
    onEvent() {
      throw new Error("Broken observer");
    },
  });
  const created = await runtime.adapter.create({ discussionId: "fixture", draft });
  assert.ok(created.comment.id);
  await assert.rejects(runtime.adapter.getRootComments(list), { code: "unavailable" });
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
    const runtime = fixture(t, { initialFailure: { target: "create", kind } });
    await assert.rejects(runtime.adapter.create({ discussionId: "fixture", draft }), (error) => {
      assert.equal(error.code, kind === "default" ? "invalid-input" : kind);
      assert.equal(error.userMessage, undefined);
      return true;
    });
  }
  const messaged = fixture(t, {
    initialFailure: {
      target: "create",
      kind: "invalid-input",
      userMessage: "Choose a different name.",
    },
  });
  await assert.rejects(messaged.adapter.create({ discussionId: "fixture", draft }), {
    code: "invalid-input",
    userMessage: "Choose a different name.",
  });
  const unknown = fixture(t, { initialFailure: { target: "create", kind: "unknown" } });
  await assert.rejects(
    unknown.adapter.create({ discussionId: "fixture", draft }),
    (error) => error instanceof Error && error.code === undefined,
  );
});

test("held requests remain pending and support cancellation", async (t) => {
  const events = [];
  const runtime = fixture(t, { holdRequests: true, onEvent: (event) => events.push(event) });
  const controller = new AbortController();
  const result = runtime.adapter.create({
    discussionId: "fixture",
    draft,
    signal: controller.signal,
  });
  await new Promise((resolve) => setTimeout(resolve, 10));
  assert.deepEqual(
    events.map((event) => event.type),
    ["start"],
  );
  controller.abort();
  await assert.rejects(result, { name: "AbortError" });
  assert.deepEqual(
    events.map((event) => event.type),
    ["start", "cancelled"],
  );
});

test("write delay applies to writes only and defaults to the shared delay", async (t) => {
  const events = [];
  const runtime = fixture(t, {
    delayMs: 0,
    writeDelayMs: 60_000,
    onEvent: (event) => events.push(`${event.type}:${event.request.operation}`),
  });
  await runtime.adapter.getRootComments(list);
  const controller = new AbortController();
  const write = runtime.adapter.create({
    discussionId: "fixture",
    draft,
    signal: controller.signal,
  });
  const cancelled = assert.rejects(write, { name: "AbortError" });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(events, ["start:getRootComments", "success:getRootComments", "start:create"]);
  controller.abort();
  await cancelled;

  runtime.configure({ delayMs: 60_000, writeDelayMs: 0 });
  await runtime.adapter.create({ discussionId: "fixture", draft });
  const readController = new AbortController();
  const read = runtime.adapter.getRootComments({ ...list, signal: readController.signal });
  const readCancelled = assert.rejects(read, { name: "AbortError" });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(events.at(-1), "start:getRootComments");
  readController.abort();
  await readCancelled;
});

for (const target of ["getRootComments", "getViewer"]) {
  const call = (runtime, signal) =>
    target === "getRootComments"
      ? runtime.adapter.getRootComments({ ...list, signal })
      : runtime.adapter.getViewer({ discussionId: "fixture", signal });

  test(`initial ${target} failure fails the first unaborted call only`, async (t) => {
    const runtime = fixture(t, { initialFailure: { target, kind: "unavailable" } });
    await runtime.adapter.create({ discussionId: "fixture", draft });
    await assert.rejects(call(runtime), { code: "unavailable" });
    await call(runtime);
    await call(runtime);
  });

  test(`aborting a matching ${target} call re-arms the initial failure synchronously`, async (t) => {
    const runtime = fixture(t, { initialFailure: { target, kind: "unavailable" } });
    const controller = new AbortController();
    const first = call(runtime, controller.signal);
    controller.abort();
    // Same tick, as in a StrictMode effect replay: no await between abort and replacement.
    const replacement = call(runtime);
    await assert.rejects(first, { name: "AbortError" });
    await assert.rejects(replacement, { code: "unavailable" });
    await call(runtime);
  });
}

test("armFailure arms while running, replaces and disarms, and fails one request", async (t) => {
  const runtime = fixture(t);
  assert.equal(runtime.getStatus().armed, null);
  runtime.armFailure({ target: "create", kind: "rate-limited" });
  assert.deepEqual(runtime.getStatus().armed, { target: "create", kind: "rate-limited" });
  runtime.armFailure({ target: "create", kind: "forbidden" });
  await runtime.adapter.getRootComments(list);
  assert.notEqual(runtime.getStatus().armed, null);
  await assert.rejects(runtime.adapter.create({ discussionId: "fixture", draft }), {
    code: "forbidden",
  });
  assert.equal(runtime.getStatus().armed, null);
  await runtime.adapter.create({ discussionId: "fixture", draft });
  runtime.armFailure({ target: "create", kind: "unknown" });
  runtime.armFailure(null);
  assert.equal(runtime.getStatus().armed, null);
  await runtime.adapter.create({ discussionId: "fixture", draft });
});

test("an armed failure returns after an abort and yields to a newer one", async (t) => {
  const runtime = fixture(t, { delayMs: 60_000 });
  runtime.armFailure({ target: "create", kind: "rate-limited" });
  const controller = new AbortController();
  const aborted = assert.rejects(
    runtime.adapter.create({ discussionId: "fixture", draft, signal: controller.signal }),
    { name: "AbortError" },
  );
  assert.equal(runtime.getStatus().armed, null);
  controller.abort();
  await aborted;
  assert.deepEqual(runtime.getStatus().armed, { target: "create", kind: "rate-limited" });

  const second = new AbortController();
  const secondAborted = assert.rejects(
    runtime.adapter.create({ discussionId: "fixture", draft, signal: second.signal }),
    { name: "AbortError" },
  );
  runtime.armFailure({ target: "create", kind: "forbidden" });
  second.abort();
  await secondAborted;
  assert.deepEqual(runtime.getStatus().armed, { target: "create", kind: "forbidden" });
});

test("holding keeps new requests pending and releasing starts their delay", async (t) => {
  const runtime = fixture(t);
  runtime.setHold(true);
  assert.equal(runtime.getStatus().holding, true);
  const read = runtime.adapter.getRootComments(list);
  let settled = false;
  read.then(() => (settled = true));
  await new Promise((resolve) => setTimeout(resolve, 15));
  assert.equal(settled, false);
  assert.deepEqual({ ...runtime.getStatus() }, { pending: 1, held: 1, holding: true, armed: null });
  runtime.setHold(false);
  assert.equal(runtime.getStatus().held, 0);
  assert.equal((await read).items.length, 2);
  assert.deepEqual(
    { ...runtime.getStatus() },
    { pending: 0, held: 0, holding: false, armed: null },
  );
  // Requests made after the release run at once.
  await runtime.adapter.getRootComments(list);
});

test("a held request that is aborted leaves the held count", async (t) => {
  const runtime = fixture(t, { holdRequests: true });
  assert.equal(runtime.getStatus().holding, true);
  const controller = new AbortController();
  const result = assert.rejects(
    runtime.adapter.create({ discussionId: "fixture", draft, signal: controller.signal }),
    { name: "AbortError" },
  );
  assert.equal(runtime.getStatus().held, 1);
  controller.abort();
  await result;
  assert.equal(runtime.getStatus().held, 0);
  assert.equal(runtime.getStatus().pending, 0);
  runtime.setHold(false);
});

test("status listeners hear each change once and can unsubscribe", async (t) => {
  const runtime = fixture(t);
  const seen = [];
  const off = runtime.subscribe(() => seen.push({ ...runtime.getStatus() }));
  const before = runtime.getStatus();
  runtime.setHold(false);
  runtime.armFailure(null);
  assert.equal(seen.length, 0);
  assert.equal(runtime.getStatus(), before);
  runtime.armFailure({ target: "getRootComments", kind: "default" });
  await assert.rejects(runtime.adapter.getRootComments(list));
  assert.deepEqual(
    seen.map((status) => [status.pending, status.armed !== null]),
    [
      [0, true],
      [1, false],
      [0, false],
    ],
  );
  off();
  runtime.armFailure({ target: "create", kind: "default" });
  assert.equal(seen.length, 3);
});
