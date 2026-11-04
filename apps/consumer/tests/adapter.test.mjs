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
const list = { discussionId: "fixture", sortBy: "newest", page: 1, limit: 2 };
test("fixture preserves paging, ordering and batched reply counts", async () => {
  const adapter = createFixtureAdapter(controls());
  const roots = await adapter.list(list);
  assert.equal(roots.totalPages, 12);
  assert.equal(roots.comments.length, 2);
  assert.equal(roots.comments[0].directReplyCount, 5);
  const oldest = await adapter.list({ ...list, sortBy: "oldest" });
  assert.notEqual(oldest.comments[0].comment.id, roots.comments[0].comment.id);
  const batch = await adapter.listFirstRepliesBatch({
    discussionId: "fixture",
    parentIds: ["fixture-root-1", "missing"],
    limit: 2,
  });
  assert.equal(batch["fixture-root-1"].totalPages, 3);
  assert.equal(batch.missing.comments.length, 0);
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
  assert.equal((await adapter.list(list)).comments[0].directReplyCount, 6);
  const updated = await adapter.update({
    commentId: created.comment.id,
    draft: { body: { source: { value: "Updated", mimeType: "text/plain" } } },
  });
  assert.equal(updated.comment.body.source.value, "Updated");
  assert(updated.comment.timestamps.updatedAt);
  await adapter.delete({ commentId: created.comment.id });
  assert.equal((await adapter.list(list)).comments[0].directReplyCount, 5);
  await adapter.delete({ commentId: "fixture-root-1" });
  assert.equal(
    (await createFixtureAdapter(state).list(list)).comments[0].comment.id,
    "fixture-root-1",
  );
});
test("fixture consumes one-shot failures and tracks viewer and empty controls", async () => {
  const state = controls();
  const adapter = createFixtureAdapter(state);
  state.failNextMutation = true;
  await assert.rejects(
    adapter.delete({ commentId: "fixture-root-1" }),
    (error) => error.kind === "invalid-input" && error.userMessage.startsWith("Fixture rejected"),
  );
  state.failNextRead = true;
  await assert.rejects(adapter.list(list), /Fixture read failed/);
  assert.equal((await adapter.list(list)).comments.length, 2);
  state.signedIn = false;
  assert.equal((await adapter.getViewerCommentPolicy()).identity, null);
  state.empty = true;
  assert.equal((await createFixtureAdapter(state).list(list)).comments.length, 0);
});
