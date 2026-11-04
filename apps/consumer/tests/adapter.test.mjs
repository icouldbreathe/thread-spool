import assert from "node:assert/strict";
import { test } from "node:test";
import { createFixtureAdapter } from "../src/adapter.ts";

const controls = () => ({
  delayMs: 0,
  failNextMutation: false,
  failNextRead: false,
  signedIn: true,
  empty: false,
});

const list = { discussionId: "fixture", sortBy: "newest", page: 1, limit: 2, previewLimit: 3 };

test("fixture preserves bounded root previews and oldest-first continuation reads", async () => {
  const adapter = createFixtureAdapter(controls());
  const roots = await adapter.getRootComments(list);
  assert.equal(roots.totalRootCount, 24);
  assert.equal(roots.items.length, 2);
  assert.equal(roots.items[0].view.directReplyCount, 45);
  const oldest = await adapter.getRootComments({ ...list, sortBy: "oldest" });
  assert.notEqual(oldest.items[0].view.comment.id, roots.items[0].view.comment.id);
  const first = await adapter.getReplies({
    discussionId: "fixture",
    parentId: "fixture-root-1",
    limit: 2,
  });
  assert.equal(first.items.length, 2);
  const next = await adapter.getReplies({
    discussionId: "fixture",
    parentId: "fixture-root-1",
    limit: 15,
    continuation: first.continuation,
  });
  assert.equal(next.items[0].view.comment.id, "fixture-reply-3");
  assert.equal(next.items.length, 15);
  assert.deepEqual(
    await adapter.getReplies({ discussionId: "fixture", parentId: "missing", limit: 15 }),
    { items: [], continuation: null },
  );
});

test("fixture supports create, escaping, update, delete and a fresh reset", async () => {
  const state = controls();
  const adapter = createFixtureAdapter(state);
  const draft = {
    parentId: "fixture-root-1",
    author: { type: "guest", displayName: "Browser user" },
    body: { source: { value: "<script>text</script>", mimeType: "text/plain" } },
  };

  const created = await adapter.create({ discussionId: "fixture", draft });
  assert.equal(created.comment.author.displayName, "Browser user");
  assert.match(created.comment.body.rendered.value, /&lt;script&gt;/);
  assert.equal((await adapter.getRootComments(list)).items[0].view.directReplyCount, 46);

  const updated = await adapter.update({
    commentId: created.comment.id,
    draft: { body: { source: { value: "Updated", mimeType: "text/plain" } } },
  });
  assert.equal(updated.comment.body.source.value, "Updated");
  assert(updated.comment.timestamps.updatedAt);
  await adapter.delete({ commentId: created.comment.id });
  assert.equal((await adapter.getRootComments(list)).items[0].view.directReplyCount, 45);
  await adapter.delete({ commentId: "fixture-root-1" });
  assert.equal(
    (await createFixtureAdapter(state).getRootComments(list)).items[0].view.comment.id,
    "fixture-root-1",
  );
});

test("fixture consumes one-shot failures and tracks viewer and empty controls", async () => {
  const state = controls();
  const adapter = createFixtureAdapter(state);

  state.failNextMutation = true;
  await assert.rejects(
    adapter.delete({ commentId: "fixture-root-1" }),
    (error) => error.code === "invalid-input" && error.userMessage.startsWith("Fixture rejected"),
  );
  state.failNextRead = true;
  await assert.rejects(adapter.getRootComments(list), /Fixture read failed/);
  assert.equal((await adapter.getRootComments(list)).items.length, 2);
  state.signedIn = false;
  assert.equal((await adapter.getViewerCommentPolicy()).identity, null);
  state.empty = true;
  assert.equal((await createFixtureAdapter(state).getRootComments(list)).items.length, 0);
});

test("fixture writes target the comment's owning discussion", async () => {
  const adapter = createFixtureAdapter(controls());
  const a = await adapter.getRootComments({ ...list, discussionId: "A" });
  const b = await adapter.getRootComments({ ...list, discussionId: "B" });
  const bId = b.items[0].view.comment.id;

  await adapter.update({
    commentId: bId,
    draft: { body: { source: { value: "Edited in B", mimeType: "text/plain" } } },
  });

  const readA = () => adapter.getRootComments({ ...list, discussionId: "A" });
  const readB = () => adapter.getRootComments({ ...list, discussionId: "B" });

  assert.equal(
    (await readA()).items[0].view.comment.body.source.value,
    a.items[0].view.comment.body.source.value,
  );
  assert.equal((await readB()).items[0].view.comment.body.source.value, "Edited in B");
  await adapter.delete({ commentId: bId });
  assert.equal((await readA()).items[0].kind, "comment");
  assert.equal((await readB()).items[0].kind, "tombstone");
});
