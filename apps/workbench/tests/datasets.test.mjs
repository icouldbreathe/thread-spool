import assert from "node:assert/strict";
import { test } from "node:test";
import {
  atLimit,
  deepLevels,
  limitLength,
  pagedReplyCount,
} from "../src/fixture/datasets/edgeCases.ts";
import { renderMarkdown } from "../src/fixture/datasets/markdown.ts";
import { createFixtureRuntime } from "../src/fixture/runtime.ts";

// The hand-written datasets: valid comments, tombstones, ids scoped to a discussion, paging.
// The generated dataset, the runtime default, is covered by the other test files.

const now = Date.parse("2026-11-04T10:00:00Z");
const page = { sortBy: "newest", page: 1, limit: 100, previewLimit: 0 };

function fixture(t, dataset, seed = {}) {
  const runtime = createFixtureRuntime({ delayMs: 0, now: () => now, seed: { dataset, ...seed } });
  t.after(() => runtime.dispose());
  return runtime;
}

/** Every node of a discussion, read through the adapter as the library reads it. */
async function readAll({ adapter }, discussionId = "fixture") {
  const nodes = [];
  async function replies(parentId) {
    let continuation;
    do {
      const slice = await adapter.getReplies({ discussionId, parentId, continuation, limit: 7 });
      for (const node of slice.items) {
        nodes.push(node);
        await replies(node.kind === "comment" ? node.view.comment.id : node.view.tombstone.id);
      }
      continuation = slice.continuation ?? undefined;
    } while (continuation);
  }
  const roots = await adapter.getRootComments({ discussionId, ...page });
  for (const node of roots.items) {
    nodes.push(node);
    await replies(node.kind === "comment" ? node.view.comment.id : node.view.tombstone.id);
  }
  return { nodes, roots };
}
const idOf = (node) => (node.kind === "comment" ? node.view.comment.id : node.view.tombstone.id);

for (const dataset of ["realistic", "edgeCases"]) {
  test(`${dataset} comments form valid trees with tombstones`, async (t) => {
    const { nodes, roots } = await readAll(fixture(t, dataset));
    const ids = nodes.map(idOf);
    assert.equal(new Set(ids).size, ids.length, "ids are unique");
    assert.equal(roots.hasNextPage, false);
    const created = new Map();
    for (const node of nodes) {
      if (node.kind === "comment") created.set(node.view.comment.id, node.view.comment);
      else assert(node.view.directReplyCount > 0, "only a comment with replies is a tombstone");
    }
    for (const node of nodes) {
      const parentId =
        node.kind === "comment" ? node.view.comment.parentId : node.view.tombstone.parentId;
      if (parentId === null) continue;
      assert(ids.includes(parentId), `${idOf(node)} has a parent`);
    }
    for (const comment of created.values()) {
      assert(comment.body.source.value.length > 0 || dataset === "edgeCases");
      assert(!/<script/i.test(comment.body.rendered?.value ?? ""), "rendered HTML is safe");
      assert(!Number.isNaN(Date.parse(comment.timestamps.createdAt)));
      const parent = created.get(comment.parentId);
      if (parent && dataset === "realistic")
        assert(
          Date.parse(comment.timestamps.createdAt) >= Date.parse(parent.timestamps.createdAt),
          `${comment.id} is not older than its parent`,
        );
      if (comment.timestamps.updatedAt)
        assert(comment.timestamps.updatedAt >= comment.timestamps.createdAt);
    }
  });
}

test("the realistic dataset pages and has the shape the stories rely on", async (t) => {
  const runtime = fixture(t, "realistic");
  const first = await runtime.adapter.getRootComments({ ...page, limit: 2, previewLimit: 3 });
  assert(first.totalRootCount >= 8 && first.totalRootCount <= 12);
  assert.equal(first.items.length, 2);
  assert.equal(first.hasNextPage, true);
  const { nodes } = await readAll(runtime);
  const comments = nodes.filter((node) => node.kind === "comment").map((node) => node.view.comment);
  assert(nodes.some((node) => node.kind === "tombstone" && node.view.tombstone.parentId === null));
  assert(
    comments.some((comment) => comment.timestamps.updatedAt),
    "an edited comment",
  );
  for (const provider of ["github", "gitlab"])
    assert(
      comments.some((comment) => comment.author.profiles?.some((p) => p.provider === provider)),
      provider,
    );
  assert(
    comments.some((comment) => comment.author.profiles?.length > 1),
    "an account with two profiles",
  );
  assert(
    comments.some((comment) => comment.author.kind === "authenticated" && !comment.author.profiles),
    "an account with no profile",
  );
  assert(comments.some((comment) => comment.author.kind === "guest"));
  assert(comments.some((comment) => comment.author.avatarUrl));
  assert(
    comments.some(
      (comment) => comment.author.kind === "authenticated" && !comment.author.avatarUrl,
    ),
  );
  assert(
    comments.filter((c) => c.parentId !== null && c.author.id === "alice").length >= 3,
    "the discussion author replies",
  );
  const squirrels = nodes.find((node) => idOf(node) === "realistic-squirrels");
  assert(squirrels.view.directReplyCount > 3, "more replies than the preview shows");
  const depth = (id) => {
    const parent = comments.find((comment) => comment.id === id)?.parentId;
    return parent ? 1 + depth(parent) : 0;
  };
  assert(Math.max(...comments.map((comment) => depth(comment.id))) >= 3);
});

test("the edge cases cover their structure and text", async (t) => {
  const runtime = fixture(t, "edgeCases");
  const { nodes } = await readAll(runtime);
  const byId = new Map(nodes.map((node) => [idOf(node), node]));
  const body = (key) => byId.get(`edge-${key}`).view.comment.body;
  assert.equal(atLimit.length, limitLength);
  assert.equal(body("text-at-limit").source.value.length, 2000);
  assert.equal(body("text-one-character").source.value.length, 1);
  assert.equal(body("text-literal-markup").source.mimeType, "text/plain");
  assert.equal(body("text-literal-markup").rendered, undefined);
  assert.equal(body("text-source-only").rendered, undefined);
  assert.deepEqual(body("text-empty-rendered").rendered, { value: "", mimeType: "text/html" });
  assert.equal(byId.get("edge-deleted-root").kind, "tombstone");
  assert.equal(byId.get("edge-deleted-root").view.directReplyCount, 2);
  assert.equal(byId.get("edge-deleted-reply-1").kind, "tombstone");
  assert.equal(byId.get("edge-deleted-reply-1").view.directReplyCount, 1);
  let deepest = "edge-deep-nesting";
  for (let level = 1; level <= deepLevels; level++) {
    deepest += "-1";
    assert.equal(byId.get(deepest)?.kind, "comment", `level ${level}`);
  }
  assert.equal(byId.get(deepest).view.directReplyCount, 0);
  assert.equal(byId.get("edge-paged-replies").view.directReplyCount, pagedReplyCount);
  const firstPage = await runtime.adapter.getReplies({
    discussionId: "fixture",
    parentId: "edge-paged-replies",
    limit: 15,
  });
  assert.equal(firstPage.items.length, 15);
  assert.notEqual(firstPage.continuation, null);
  const dates = (key) => byId.get(`edge-${key}`).view.comment.timestamps;
  assert(Date.parse(dates("time-future").createdAt) > now, "posted in the future");
  assert.equal(Date.parse(dates("time-now").createdAt), now);
  assert(now - Date.parse(dates("time-years-old").createdAt) > 3 * 365 * 86_400_000);
  assert(dates("time-edited").updatedAt > dates("time-edited").createdAt);
  assert.equal(
    byId.get("edge-name-unlabelled-provider").view.comment.author.profiles[0].provider,
    "example-sso",
  );
});

test("hand-written ids are scoped to the discussion and writes find them by id", async (t) => {
  const runtime = fixture(t, "realistic");
  const { adapter } = runtime;
  const main = await readAll(runtime);
  const other = await readAll(runtime, "second");
  assert(other.nodes.every((node) => idOf(node).startsWith("second:")));
  const all = [...main.nodes, ...other.nodes].map(idOf);
  assert.equal(new Set(all).size, all.length, "no id repeats across discussions");
  // A tombstone comes from the tree in the discussion it belongs to, and in no other.
  assert.equal(
    other.nodes.find((node) => idOf(node) === "second:realistic-deleted-question").kind,
    "tombstone",
  );
  await adapter.update({
    commentId: "second:realistic-thanks",
    draft: { body: { source: { value: "Edited", mimeType: "text/plain" } } },
  });
  const edited = (await readAll(runtime, "second")).nodes.find(
    (node) => idOf(node) === "second:realistic-thanks",
  );
  assert.equal(edited.view.comment.body.source.value, "Edited");
  await adapter.delete({ commentId: "second:realistic-thanks" });
  const after = await readAll(runtime, "second");
  assert(!after.nodes.some((node) => idOf(node) === "second:realistic-thanks"));
  assert((await readAll(runtime)).nodes.some((node) => idOf(node) === "realistic-thanks"));
  await assert.rejects(
    adapter.update({
      commentId: "realistic-deleted-question",
      draft: { body: { source: { value: "No", mimeType: "text/plain" } } },
    }),
    { code: "not-found" },
  );
  await assert.rejects(
    adapter.create({
      discussionId: "fixture",
      draft: {
        parentId: "realistic-deleted-question",
        guestName: "Guest",
        body: { source: { value: "No", mimeType: "text/plain" } },
      },
    }),
    { code: "invalid-input" },
  );
});

test("a thread seed keeps one realistic thread and the dataset must exist", async (t) => {
  const { nodes } = await readAll(fixture(t, "realistic", { thread: "first-visitor" }));
  assert.deepEqual(
    nodes.map(idOf),
    ["realistic-first-visitor", "realistic-first-visitor-1", "realistic-first-visitor-2"].sort(),
  );
  await assert.rejects(
    fixture(t, "realistic", { thread: "missing" }).adapter.getRootComments({
      discussionId: "fixture",
      ...page,
    }),
  );
  assert.throws(
    () => createFixtureRuntime({ seed: { dataset: "nope" } }),
    /Unknown fixture dataset/,
  );
});

test("rendered Markdown is escaped, simple HTML", () => {
  assert.equal(
    renderMarkdown("A <script>x</script> & **bold** `a<b` [l](https://example.com/?a=1&b=2)"),
    '<p>A &lt;script&gt;x&lt;/script&gt; &amp; <strong>bold</strong> <code>a&lt;b</code> <a href="https://example.com/?a=1&amp;b=2">l</a></p>',
  );
  assert.equal(
    renderMarkdown("- one\n  - two\n- three\n\n> quote\n\n```\ncode <b>\n\nmore\n```"),
    "<ul><li>one<ul><li>two</li></ul></li><li>three</li></ul><blockquote><p>quote</p></blockquote><pre><code>code &lt;b&gt;\n\nmore</code></pre>",
  );
  assert.equal(renderMarkdown("[x](javascript:alert(1))"), "<p>[x](javascript:alert(1))</p>");
});

test("a picture renders as an escaped image from a web or root-relative address only", () => {
  assert.equal(
    renderMarkdown('![A *robin* & "feeder"](/birds/a.svg?x=1&y=2)'),
    '<p><img alt="A *robin* &amp; &quot;feeder&quot;" src="/birds/a.svg?x=1&amp;y=2"></p>',
  );
  assert.equal(
    renderMarkdown("See ![chart](https://example.com/c.png) and **more**."),
    '<p>See <img alt="chart" src="https://example.com/c.png"> and <strong>more</strong>.</p>',
  );
  // A picture alone on its line is its own paragraph, apart from the lines around it.
  assert.equal(
    renderMarkdown("Before\n![one](/a.svg)\nAfter"),
    '<p>Before</p><p><img alt="one" src="/a.svg"></p><p>After</p>',
  );
  // Inside code, it stays code.
  assert.equal(renderMarkdown("`![x](/a.svg)`"), "<p><code>![x](/a.svg)</code></p>");
  for (const source of [
    "![x](javascript:alert(1))",
    "![x](//example.com/a.svg)",
    "![x](data:image/svg+xml,a)",
    "![x](a.svg)",
    "![x]()",
  ])
    assert.equal(renderMarkdown(source).includes("<img"), false, source);
});
