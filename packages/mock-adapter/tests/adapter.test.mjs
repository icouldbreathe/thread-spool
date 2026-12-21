import assert from "node:assert/strict";
import { test } from "node:test";
import { buildTree, createMockAdapter, thread } from "@thread-spool/mock-adapter";

const now = Date.parse("2026-11-04T10:00:00Z");
const alice = { kind: "authenticated", id: "alice", displayName: "Alice", profiles: [] };
const morgan = { kind: "authenticated", id: "morgan", displayName: "Morgan", profiles: [] };
const guestAuthor = { kind: "guest", displayName: "Visitor" };

// Three roots, newest first: c (no replies), b (one reply), a (two replies, one deleted).
const threads = {
  a: thread({
    ago: "3h",
    author: alice,
    body: "Oldest",
    replies: [
      { ago: "2h", author: guestAuthor, body: "First reply" },
      { ago: "1h", deleted: true, replies: [{ ago: "30m", author: alice, body: "Kept" }] },
    ],
  }),
  b: thread({
    ago: "2h",
    author: guestAuthor,
    body: "Middle",
    replies: [{ ago: "1h", author: alice, body: "Reply" }],
  }),
  c: thread({ ago: "1h", author: alice, body: "Newest" }),
};

const seed = () => buildTree("t", threads, now);
const page = { discussionId: "d", sortBy: "newest", page: 1, limit: 10, previewLimit: 0 };

function make(options = {}) {
  let viewer = "viewer" in options ? options.viewer : { account: alice };
  const adapter = createMockAdapter({
    seed,
    viewer: () => viewer,
    now: () => now,
    ...options.rest,
  });

  return { adapter, setViewer: (next) => (viewer = next) };
}

const idsOf = (slice) =>
  slice.items.map((item) =>
    item.kind === "comment" ? item.view.comment.id : item.view.tombstone.id,
  );

test("roots sort newest, oldest and by reply count", async () => {
  const { adapter } = make();
  assert.deepEqual(idsOf(await adapter.getRoots(page)), ["t-c", "t-b", "t-a"]);

  assert.deepEqual(idsOf(await adapter.getRoots({ ...page, sortBy: "oldest" })), [
    "t-a",
    "t-b",
    "t-c",
  ]);

  assert.deepEqual(idsOf(await adapter.getRoots({ ...page, sortBy: "most-replies" })), [
    "t-a",
    "t-b",
    "t-c",
  ]);

  await assert.rejects(adapter.getRoots({ ...page, sortBy: "random" }), { code: "invalid-input" });
});

test("roots page with a total and a next-page flag", async () => {
  const { adapter } = make();
  const first = await adapter.getRoots({ ...page, limit: 2 });

  assert.equal(first.totalRootCount, 3);
  assert.equal(first.hasNextPage, true);

  const second = await adapter.getRoots({ ...page, limit: 2, page: 2 });
  assert.deepEqual(idsOf(second), ["t-a"]);
  assert.equal(second.hasNextPage, false);
});

test("previews and continuation paging through replies", async () => {
  const { adapter } = make();
  const roots = await adapter.getRoots({ ...page, sortBy: "oldest", previewLimit: 1 });
  const preview = roots.items[0].replies;

  assert.deepEqual(idsOf(preview), ["t-a-1"]);
  assert.notEqual(preview.continuation, null);

  const rest = await adapter.getReplies({
    discussionId: "d",
    parentId: "t-a",
    continuation: preview.continuation,
    limit: 10,
  });

  assert.deepEqual(idsOf(rest), ["t-a-2"]);
  assert.equal(rest.continuation, null);
});

test("a continuation from another parent is invalid", async () => {
  const { adapter } = make();
  const roots = await adapter.getRoots({ ...page, sortBy: "oldest", previewLimit: 1 });
  await assert.rejects(
    adapter.getReplies({
      discussionId: "d",
      parentId: "t-b",
      continuation: roots.items[0].replies.continuation,
      limit: 10,
    }),
    { code: "invalid-continuation" },
  );

  await assert.rejects(
    adapter.getReplies({ discussionId: "d", parentId: "t-a", continuation: "nope", limit: 10 }),
    { code: "invalid-continuation" },
  );
});

test("seeded deletions are tombstones; a delete keeps a comment with replies as one", async () => {
  const { adapter } = make();
  const replies = await adapter.getReplies({ discussionId: "d", parentId: "t-a", limit: 10 });

  assert.equal(replies.items[1].kind, "tombstone");

  await adapter.delete({ discussionId: "d", commentId: "t-b" });

  const after = await adapter.getRoots(page);
  assert.equal(after.items.find((item) => item.view.tombstone?.id === "t-b")?.kind, "tombstone");

  await adapter.delete({ discussionId: "d", commentId: "t-c" });
  assert.deepEqual(idsOf(await adapter.getRoots(page)), ["t-b", "t-a"]);
});

test("created and updated comments render Markdown or escape plain text", async () => {
  const { adapter } = make();
  const markdown = await adapter.create({
    discussionId: "d",
    draft: { parentId: null, body: { source: { value: "**hi**", mimeType: "text/markdown" } } },
  });

  assert.match(markdown.comment.body.rendered.value, /<strong>hi<\/strong>/);
  assert.equal(markdown.comment.id, "d:created-1");

  const plain = await adapter.create({
    discussionId: "d",
    draft: { parentId: null, body: { source: { value: "<script>", mimeType: "text/plain" } } },
  });

  assert.equal(plain.comment.body.rendered.value, "<p>&lt;script&gt;</p>");

  const updated = await adapter.update({
    commentId: plain.comment.id,
    draft: { parentId: null, body: { source: { value: "*x*", mimeType: "text/markdown" } } },
  });

  assert.match(updated.comment.body.rendered.value, /<em>x<\/em>/);
  assert.equal(updated.comment.timestamps.updatedAt, new Date(now).toISOString());
});

test("a guest must give a name", async () => {
  const { adapter } = make({ viewer: null });
  const draft = { parentId: null, body: { source: { value: "hi", mimeType: "text/plain" } } };

  await assert.rejects(adapter.create({ discussionId: "d", draft }), { code: "invalid-input" });

  const created = await adapter.create({
    discussionId: "d",
    draft: { ...draft, guestName: "Pat" },
  });

  assert.deepEqual(created.comment.author, { kind: "guest", displayName: "Pat" });
});

test("permissions follow the viewer, read on each call", async () => {
  const { adapter, setViewer } = make({ viewer: null });
  let viewer = await adapter.getViewer({});

  assert.equal(viewer.id, null);
  assert.equal(viewer.permissions.canEditOwn, false);

  setViewer({ account: alice });
  viewer = await adapter.getViewer({});
  assert.equal(viewer.id, "alice");
  assert.equal(viewer.permissions.canEditOwn, true);
  assert.equal(viewer.permissions.canEditAny, false);

  setViewer({ account: morgan, moderator: true });
  viewer = await adapter.getViewer({});
  assert.equal(viewer.permissions.canDeleteAny, true);
});

test("an aborted signal rejects with its reason", async () => {
  const { adapter } = make();
  const controller = new AbortController();

  controller.abort(new Error("stop"));
  await assert.rejects(adapter.getRoots({ ...page, signal: controller.signal }), {
    message: "stop",
  });
});

test("adapters from one seed do not share changes", async () => {
  const one = make().adapter;
  const two = make().adapter;

  await one.getRoots(page);
  await one.delete({ discussionId: "d", commentId: "t-c" });
  assert.equal((await one.getRoots(page)).totalRootCount, 2);
  assert.equal((await two.getRoots(page)).totalRootCount, 3);
});
