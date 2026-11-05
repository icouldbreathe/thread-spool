import assert from "node:assert/strict";
import { test } from "node:test";
import { createVerificationAdapter } from "../src/adapter.ts";

const input = {
  discussionId: "verification",
  sortBy: "newest",
  page: 1,
  limit: 2,
  previewLimit: 3,
};
test("verification data persists writes and failures remain local to one consumer instance", async () => {
  const a = createVerificationAdapter({ delayMs: 0 });
  const b = createVerificationAdapter({ delayMs: 0 });
  const create = {
    discussionId: input.discussionId,
    draft: {
      parentId: null,
      author: { type: "guest", displayName: "Guest" },
      body: { source: { value: "Saved", mimeType: "text/plain" } },
    },
  };
  a.failNext("create");
  await assert.rejects(a.adapter.create(create), { code: "invalid-input" });
  await a.adapter.create(create);
  assert.equal(
    (await a.adapter.getRootComments(input)).items[0].view.comment.body.source.value,
    "Saved",
  );
  assert.equal((await b.adapter.getRootComments(input)).totalRootCount, 24);
});
test("verification reads expose bounded previews and respect cancellation", async () => {
  const { adapter } = createVerificationAdapter({ delayMs: 0 });
  const roots = await adapter.getRootComments(input);
  assert.equal(roots.items[0].replies.items.length, 3);
  assert(roots.items[0].replies.items.every((item) => item.replies === null));
  const controller = new AbortController();
  const pending = adapter.getRootComments({ ...input, signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
});

test("deleting verification replies updates counts and removes empty tombstones", async () => {
  const { adapter } = createVerificationAdapter({ delayMs: 0 });
  await adapter.delete({ commentId: "reply-2" });
  const roots = await adapter.getRootComments({ ...input, limit: 24 });
  assert.equal(roots.items[0].view.directReplyCount, 44);
  assert.equal(
    (await adapter.getReplies({ discussionId: input.discussionId, parentId: "root-1", limit: 50 }))
      .items.length,
    44,
  );
  await adapter.delete({ commentId: "orphan" });
  const after = await adapter.getRootComments({ ...input, limit: 24 });
  assert.equal(after.totalRootCount, 23);
  assert(!after.items.some((item) => item.kind === "tombstone" && item.id === "root-3"));
});
