import assert from "node:assert/strict";
import { test } from "node:test";
import {
  atLimit,
  deepLevels,
  limitLength,
  pagedReplyCount,
} from "../src/fixture/datasets/edgeCases.ts";
import { createFixtureRuntime } from "../src/fixture/runtime.ts";

const now = Date.parse("2026-11-04T10:00:00Z");
const page = { sortBy: "newest", page: 1, limit: 100, previewLimit: 0 };

/** The generated dataset's first page, and the replies to its first comment. */
const list = { discussionId: "fixture", ...page, limit: 2, previewLimit: 3 };
const replies = { discussionId: "fixture", parentId: "fixture-root-1", limit: 2 };

function fixture(t, dataset, seed = {}) {
  const runtime = createFixtureRuntime({ delayMs: 0, now: () => now, seed: { dataset, ...seed } });
  t.after(() => runtime.dispose());
  return runtime;
}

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

  const roots = await adapter.getRoots({ discussionId, ...page });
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
  const first = await runtime.adapter.getRoots({ ...page, limit: 2, previewLimit: 3 });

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

test("hand-written ids are scoped to the discussion", async (t) => {
  const runtime = fixture(t, "realistic");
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
});

test("a thread seed keeps one realistic thread and the dataset must exist", async (t) => {
  const { nodes } = await readAll(fixture(t, "realistic", { thread: "first-visitor" }));
  assert.deepEqual(
    nodes.map(idOf),
    ["realistic-first-visitor", "realistic-first-visitor-1", "realistic-first-visitor-2"].sort(),
  );

  await assert.rejects(
    fixture(t, "realistic", { thread: "missing" }).adapter.getRoots({
      discussionId: "fixture",
      ...page,
    }),
  );

  assert.throws(
    () => createFixtureRuntime({ seed: { dataset: "nope" } }),
    /Unknown fixture dataset/,
  );
});

test("the generated dataset has the sizes the stories rely on", async (t) => {
  const { nodes, roots } = await readAll(fixture(t, "generated"));

  assert.equal(roots.totalRootCount, 24);
  assert.equal(nodes.find((node) => idOf(node) === "fixture-root-1").view.directReplyCount, 45);
  assert(nodes.some((node) => idOf(node) === "fixture-nested-5"));
});

test("zero and small datasets never create missing parents", async (t) => {
  for (const rootCount of [0, 1, 2]) {
    const { adapter } = fixture(t, "generated", { rootCount, replyCount: 0, nestedDepth: 5 });
    const page = await adapter.getRoots({ ...list, limit: 10 });

    assert.equal(page.items.length, rootCount);
    assert.equal(page.hasNextPage, false);
    assert(page.items.every((node) => node.kind === "comment" && node.view.directReplyCount === 0));
    assert.deepEqual(await adapter.getReplies(replies), { items: [], continuation: null });
  }

  const { adapter } = fixture(t, "generated", {
    nestedDepth: 0,
    mixedAuthors: false,
    deletedParent: false,
  });
  const page = await adapter.getRoots({ ...list, limit: 24 });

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
    const { adapter } = fixture(t, "generated", seed);
    const page = await adapter.getRoots(list);
    return page.items[0].view.comment.body.rendered.value;
  };

  assert.match(await body({}), /<ul>/);

  assert.equal(
    await body({ plainRoot: true }),
    "<p>Fixture comment 1. Test reply, edit, delete and pagination.</p>",
  );
});

test("deleted-parent samples only tombstone the third root when it exists", async (t) => {
  for (const rootCount of [0, 1, 2, 3]) {
    const { adapter } = fixture(t, "generated", { rootCount, replyCount: 1, nestedDepth: 3 });
    const page = await adapter.getRoots({ ...list, limit: 24 });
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

      parentId = idOf(nested.items[0]);
    }

    if (rootCount === 3) {
      const orphan = await adapter.getReplies({ ...replies, parentId: "fixture-root-3" });
      assert.equal(idOf(orphan.items[0]), "fixture-orphan-1");
    }
  }
});
