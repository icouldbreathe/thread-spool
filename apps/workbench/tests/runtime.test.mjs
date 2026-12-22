import assert from "node:assert/strict";
import { test } from "node:test";
import { createFixtureRuntime } from "../src/fixture/runtime.ts";

// What the workbench controls: delays, holding, failures and events. The backend's own rules are
// tested in packages/mock-adapter, and the sample data in datasets.test.mjs.

const list = { discussionId: "fixture", sortBy: "newest", page: 1, limit: 2, previewLimit: 3 };
const replies = { discussionId: "fixture", parentId: "fixture-root-1", limit: 2 };

const draft = {
  parentId: null,
  guestName: "Browser user",
  body: { source: { value: "<script>text</script>", mimeType: "text/plain" } },
};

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

test("viewer and root totals can change without discarding writes", async (t) => {
  const runtime = fixture(t);
  await runtime.adapter.create({ discussionId: "fixture", draft });
  runtime.configure({ viewer: "guest", includeRootTotal: false });

  const guest = await runtime.adapter.getViewer({ discussionId: "fixture" });
  assert.equal(guest.id, null);

  const roots = await runtime.adapter.getRoots(list);
  assert.equal(roots.totalRootCount, undefined);
  assert.equal(roots.items[0].view.comment.body.source.value, "<script>text</script>");

  runtime.configure({ viewer: "alice" });

  const alice = await runtime.adapter.getViewer({ discussionId: "fixture" });
  assert.equal(alice.id, "alice");

  runtime.configure({ viewer: "morgan" });

  const morgan = await runtime.adapter.getViewer({ discussionId: "fixture" });
  assert.equal(morgan.id, "morgan");
  assert.equal(morgan.permissions.canEditAny, true);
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
    initialFailure: { target: "getRoots", kind: "default" },
    onEvent: (event) => events.push(event),
  });

  const first = runtime.adapter.getRoots(list);
  runtime.configure({ delayMs: 0 });

  const second = runtime.adapter.getRoots(list);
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
  assert.equal((await runtime.adapter.getRoots(list)).totalRootCount, 24);
  // The cancelled request handed the failure back: the next write fails, then one succeeds.
  await assert.rejects(runtime.adapter.create({ discussionId: "fixture", draft }), {
    code: "invalid-input",
  });
  assert.equal((await runtime.adapter.getRoots(list)).totalRootCount, 24);
  assert.ok((await runtime.adapter.create({ discussionId: "fixture", draft })).comment.id);

  await assert.rejects(
    runtime.adapter.create({ discussionId: "fixture", draft, signal: controller.signal }),
    (error) => error === reason,
  );

  assert.equal(events[1].type, "cancelled");
});

test("request events copy each call, without its signal", async (t) => {
  const events = [];
  const runtime = fixture(t, { onEvent: (event) => events.push(event) });
  const input = { discussionId: "fixture", draft: structuredClone(draft) };

  const write = runtime.adapter.create({ ...input, signal: new AbortController().signal });
  // Changing what was sent, or an event already received, changes no other event.
  input.draft.body.source.value = "Changed after sending";
  events[0].request.args.draft.guestName = "Changed in the event";
  await write;

  assert.deepEqual(
    events.map((event) => [event.type, event.request.status]),
    [
      ["start", "pending"],
      ["success", "success"],
    ],
  );
  assert.deepEqual(events[1].request.args, { discussionId: "fixture", draft });
});

test("disposing isolates pending work and disconnects observation", async (t) => {
  const events = [];
  const runtime = fixture(t, { delayMs: 100, onEvent: (event) => events.push(event) });
  const pending = runtime.adapter.create({ discussionId: "fixture", draft });

  assert.equal(events.length, 1);

  runtime.dispose();
  await assert.rejects(pending, { name: "AbortError" });
  assert.equal(events.length, 1);
  await assert.rejects(runtime.adapter.getRoots(list), { name: "AbortError" });
  assert.equal((await fixture(t).adapter.getRoots(list)).totalRootCount, 24);
});

test("disposing an unused runtime rejects later calls", async (t) => {
  const runtime = fixture(t);
  runtime.dispose();
  await assert.rejects(runtime.adapter.getRoots(list), { name: "AbortError" });
});

test("observer failures cannot change operation outcomes", async (t) => {
  const runtime = fixture(t, {
    initialFailure: { target: "getRoots", kind: "unavailable" },
    onEvent() {
      throw new Error("Broken observer");
    },
  });

  const created = await runtime.adapter.create({ discussionId: "fixture", draft });
  assert.ok(created.comment.id);
  await assert.rejects(runtime.adapter.getRoots(list), { code: "unavailable" });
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

test("write delay applies to writes only and defaults to the shared delay", async (t) => {
  const events = [];
  const runtime = fixture(t, {
    delayMs: 0,
    writeDelayMs: 60_000,
    onEvent: (event) => events.push(`${event.type}:${event.request.operation}`),
  });

  await runtime.adapter.getRoots(list);

  const controller = new AbortController();
  const write = runtime.adapter.create({
    discussionId: "fixture",
    draft,
    signal: controller.signal,
  });

  const cancelled = assert.rejects(write, { name: "AbortError" });
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.deepEqual(events, ["start:getRoots", "success:getRoots", "start:create"]);

  controller.abort();
  await cancelled;

  runtime.configure({ delayMs: 60_000, writeDelayMs: 0 });
  await runtime.adapter.create({ discussionId: "fixture", draft });

  const readController = new AbortController();
  const read = runtime.adapter.getRoots({ ...list, signal: readController.signal });
  const readCancelled = assert.rejects(read, { name: "AbortError" });

  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(events.at(-1), "start:getRoots");

  readController.abort();
  await readCancelled;
});

test("an initial failure fails the first matching call only", async (t) => {
  const runtime = fixture(t, { initialFailure: { target: "getRoots", kind: "unavailable" } });
  await runtime.adapter.create({ discussionId: "fixture", draft });
  await assert.rejects(runtime.adapter.getRoots(list), { code: "unavailable" });
  await runtime.adapter.getRoots(list);
  await runtime.adapter.getRoots(list);
});

test("aborting the call that took the failure re-arms it synchronously", async (t) => {
  const runtime = fixture(t, { initialFailure: { target: "getRoots", kind: "unavailable" } });
  const controller = new AbortController();
  const first = runtime.adapter.getRoots({ ...list, signal: controller.signal });

  controller.abort();

  // Same tick, as in a StrictMode effect replay: no await between abort and replacement.
  const replacement = runtime.adapter.getRoots(list);
  await assert.rejects(first, { name: "AbortError" });
  await assert.rejects(replacement, { code: "unavailable" });

  await runtime.adapter.getRoots(list);
});

test("armFailure arms while running, replaces and disarms, and fails one request", async (t) => {
  const runtime = fixture(t);
  assert.equal(runtime.getStatus().armed, null);

  runtime.armFailure({ target: "create", kind: "rate-limited" });
  assert.deepEqual(runtime.getStatus().armed, { target: "create", kind: "rate-limited" });

  runtime.armFailure({ target: "create", kind: "forbidden" });
  await runtime.adapter.getRoots(list);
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

  const read = runtime.adapter.getRoots(list);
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
  await runtime.adapter.getRoots(list);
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

  runtime.armFailure({ target: "getRoots", kind: "default" });
  await assert.rejects(runtime.adapter.getRoots(list));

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
