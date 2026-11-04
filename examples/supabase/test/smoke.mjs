import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import { createSupabaseThreadSpoolAdapter } from "../src/adapter.ts";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_PUBLISHABLE_KEY;

assert.equal(
  new URL(url).hostname,
  "tlreixzqptnvtwrclxwo.supabase.co",
  "Smoke tests target the approved new development project only",
);

const clients = [0, 1].map(() =>
  createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }),
);

for (const [n, client] of clients.entries()) {
  const { data, error } = await client.auth.signInWithPassword({
    email: process.env[`SMOKE_USER_${n}_EMAIL`],
    password: process.env[`SMOKE_USER_${n}_PASSWORD`],
  });

  assert.equal(error, null);

  assert.equal(data.user.id, process.env[`SMOKE_USER_${n}_ID`]);
}

const [adapter, other] = clients.map((client) => createSupabaseThreadSpoolAdapter({ client }));

const discussionId = `  __adapter_smoke_${crypto.randomUUID()} 🧵  `;

const draft = (value, parentId = null) => ({
  parentId,
  author: { type: "authenticated" },
  body: { source: { value, mimeType: "text/markdown" } },
});

let root;
try {
  root = await adapter.create({
    discussionId,
    draft: draft("**Canonical** <script>unsafe()</script>"),
  });

  assert.match(root.comment.body.rendered.value, /<strong>Canonical<\/strong>/);
  assert.doesNotMatch(root.comment.body.rendered.value, /script|unsafe\(\)/);
  assert.equal(root.comment.author.identity.id, process.env.SMOKE_USER_0_ID);

  const replies = await Promise.all(
    Array.from({ length: 18 }, (_, n) =>
      adapter.create({ discussionId, draft: draft(`Reply ${n + 1}`, root.comment.id) }),
    ),
  );

  await adapter.create({ discussionId, draft: draft("Nested", replies[0].comment.id) });

  const page = await adapter.getRootComments({
    discussionId,
    sortBy: "newest",
    page: 1,
    limit: 10,
    previewLimit: 3,
  });

  assert.equal(page.totalRootCount, 1);
  assert.equal(page.items[0].view.directReplyCount, 18);
  assert.equal(page.items[0].replies.items.length, 3);
  assert(page.items[0].replies.items.every((item) => item.replies === null));

  const first = await adapter.getReplies({ discussionId, parentId: root.comment.id, limit: 3 });
  const rest = await adapter.getReplies({
    discussionId,
    parentId: root.comment.id,
    limit: 17,
    continuation: first.continuation,
  });

  assert.equal(first.items.length, 3);
  assert.equal(rest.items.length, 15);
  assert.equal(rest.continuation, null);
  assert.equal(
    new Set([...first.items, ...rest.items].map((item) => item.view.comment.id)).size,
    18,
  );

  await assert.rejects(
    adapter.getReplies({
      discussionId: "wrong",
      parentId: root.comment.id,
      limit: 15,
      continuation: first.continuation,
    }),
    (error) => error instanceof ThreadSpoolError && error.code === "invalid-continuation",
  );

  const edited = await adapter.update({
    commentId: root.comment.id,
    draft: { body: { source: { value: "Updated", mimeType: "text/plain" } } },
  });

  assert.equal(edited.comment.body.source.value, "Updated");
  assert(edited.comment.timestamps.updatedAt);

  await assert.rejects(
    other.update({
      commentId: root.comment.id,
      draft: { body: { source: { value: "Hijack", mimeType: "text/plain" } } },
    }),
    (error) => error instanceof ThreadSpoolError && error.code === "forbidden",
  );

  const raw = await clients[0]
    .from("thread_spool_comments")
    .update({ rendered_html: "<script>" })
    .eq("id", root.comment.id);

  assert.equal(raw.error?.code, "42501");

  const viewer = await adapter.getViewerCommentPolicy();

  assert.deepEqual(viewer.identity, { provider: "supabase", id: process.env.SMOKE_USER_0_ID });
  assert.equal(viewer.canModerate, false);

  await adapter.delete({ commentId: root.comment.id });
  root = null;

  const empty = await adapter.getRootComments({
    discussionId,
    sortBy: "oldest",
    page: 1,
    limit: 10,
    previewLimit: 3,
  });

  assert.equal(empty.totalRootCount, 0);

  assert.deepEqual(empty.items, []);
  console.log(
    "Actual SDK/Auth/Edge/SQL smoke passed: canonical sanitization, 18 replies + nesting, cursor scope/size changes, ownership, direct-write denial, policy and subtree removal.",
  );
} finally {
  if (root) await adapter.delete({ commentId: root.comment.id });

  for (const client of clients) await client.auth.signOut();
}
