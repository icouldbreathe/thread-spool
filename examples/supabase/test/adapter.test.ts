import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import {
  commentSchema,
  commentViewSchema,
  replySliceSchema,
  rootPageSchema,
  validateThreadSpoolAdapter,
  viewerSchema,
} from "@icouldbreathe/thread-spool/schema";
import { createSupabaseThreadSpoolAdapter, type CommentRow, type FeedRow } from "../src/adapter.ts";

const id = "00000000-0000-4000-8000-000000000001";

const saved: CommentRow = {
  id,
  parent_id: null,
  guest_name: "Ada",
  body: "Text",
  created_at: "2026-01-01T00:00:00.123456+00:00",
};

const row: FeedRow = { ...saved, reply_count: 2 };

function setup(respond: (url: URL, init: RequestInit) => Response | Promise<Response>) {
  const seen: { url: URL; init: RequestInit }[] = [];
  const client = createClient("https://example.supabase.co", "sb_publishable_test", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init = {}) => {
        const url = new URL(String(input));
        seen.push({ url, init });
        return respond(url, init);
      },
    },
  });
  return { adapter: createSupabaseThreadSpoolAdapter({ client }), seen };
}

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } });

const code = (expected: string) => (error: unknown) =>
  error instanceof ThreadSpoolError && error.code === expected;

const page = { discussionId: "A", sortBy: "newest", page: 2, limit: 2, previewLimit: 3 } as const;

const withCount = (body: unknown, total: number) => () =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json", "Content-Range": `2-3/${total}` },
  });

test("a root page is numbered, counted exactly and in a fixed order", async () => {
  const { adapter, seen } = setup(withCount([row, row], 5));
  const result = await adapter.getRoots(page);

  assert.deepEqual(rootPageSchema.parse(result), result);
  assert.equal(result.items.length, 2);
  assert.equal(result.totalRootCount, 5);
  assert.equal(result.hasNextPage, true);
  const query = seen[0].url.searchParams;
  assert.equal(query.get("discussion_id"), "eq.A");
  assert.equal(query.get("parent_id"), "is.null");
  assert.equal(query.get("order"), "created_at.desc,id.desc");
  assert.equal(query.get("offset"), "2");
  assert.equal(query.get("limit"), "2");
  assert.match(String(new Headers(seen[0].init.headers).get("prefer")), /count=exact/);

  const last = setup(withCount([row], 3));
  const final = await last.adapter.getRoots(page);
  assert.equal(final.hasNextPage, false);
  assert.equal(final.totalRootCount, 3);
});

test("oldest is the exact reverse of newest, ties included, and other orders are refused", async () => {
  const { adapter, seen } = setup(withCount([row], 1));
  await adapter.getRoots({ ...page, sortBy: "oldest" });
  assert.equal(seen[0].url.searchParams.get("order"), "created_at.asc,id.asc");
  await assert.rejects(adapter.getRoots({ ...page, sortBy: "popular" }), code("invalid-input"));
  assert.equal(seen.length, 1);
});

const request = { discussionId: "A", parentId: id, limit: 2 };
const second = { ...row, id: "00000000-0000-4000-8000-000000000002" };

test("replies are read oldest first, one row extra shows whether more follow", async () => {
  const { adapter, seen } = setup(() => json([row, second, row]));
  const first = await adapter.getReplies(request);

  assert.deepEqual(replySliceSchema.parse(first), first);
  assert.equal(first.items.length, 2);
  const query = seen[0].url.searchParams;
  assert.equal(query.get("parent_id"), `eq.${id}`);
  assert.equal(query.get("order"), "created_at.asc,id.asc");
  assert.equal(query.get("limit"), "3");
  assert.equal(query.get("or"), null);
  assert(first.continuation);

  const end = setup(() => json([row]));
  assert.equal((await end.adapter.getReplies(request)).continuation, null);
});

test("a continuation resumes after the last reply read, by time and then id", async () => {
  const { adapter, seen } = setup(() => json([row, second, row]));
  const { continuation } = await adapter.getReplies(request);
  assert(continuation);

  await adapter.getReplies({ ...request, continuation });
  const at = second.created_at;
  assert.equal(
    seen[1].url.searchParams.get("or"),
    `(created_at.gt.${at},and(created_at.eq.${at},id.gt.${second.id}))`,
  );
});

test("a continuation that is not one of ours is refused before any request", async () => {
  const encode = (text: string) => btoa(text).replaceAll("+", "-").replaceAll("/", "_");
  const { adapter, seen } = setup(() => json([row]));
  const bad = [
    "2",
    "not base64!",
    encode("nonsense"),
    encode(`2026-01-01T00:00:00+00:00|not-an-id`),
    // Would add a condition to the filter if it were passed on.
    encode(`2026-01-01T00:00:00+00:00)|${id}`),
    encode(`2026-01-01T00:00:00+00:00,id.gt.${id}|${id}`),
    encode(`2026-01-01T00:00:00+00:00|${id}),id.not.is.null`),
    encode(`x,or(id.not.is.null)|${id}`),
  ];
  for (const continuation of bad) {
    await assert.rejects(
      adapter.getReplies({ ...request, continuation }),
      code("invalid-continuation"),
    );
  }
  assert.equal(seen.length, 0);
});

test("a row becomes a guest comment with no replies loaded", async () => {
  const { adapter } = setup(withCount([row], 1));
  const { items } = await adapter.getRoots({ ...page, page: 1 });
  const [item] = items;
  assert(item.kind === "comment");

  assert.equal(item.replies, null);
  const view = commentViewSchema.parse(item.view);
  assert.deepEqual(view.comment.author, { kind: "guest", displayName: "Ada" });
  assert.deepEqual(view.comment.body, { source: { value: "Text", mimeType: "text/plain" } });
  assert.deepEqual(view.comment.timestamps, { createdAt: saved.created_at });
  assert.equal(view.directReplyCount, 2);
});

test("a post sends the typed name and returns the saved row, with no second read", async () => {
  const { adapter, seen } = setup(() => json([saved]));
  const body = { source: { value: "Text", mimeType: "text/plain" } };

  const created = await adapter.create({
    discussionId: "A",
    draft: { parentId: id, guestName: "  Ada ", body },
  });
  assert.deepEqual(commentSchema.parse(created.comment), created.comment);
  assert.deepEqual(created.comment.author, { kind: "guest", displayName: "Ada" });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].init.method, "POST");
  assert.deepEqual(JSON.parse(String(seen[0].init.body)), {
    discussion_id: "A",
    parent_id: id,
    guest_name: "Ada",
    body: "Text",
  });
  assert.match(seen[0].url.searchParams.get("select") ?? "", /guest_name/);

  for (const guestName of [undefined, "", "   "]) {
    await assert.rejects(
      adapter.create({ discussionId: "A", draft: { parentId: null, guestName, body } }),
      code("invalid-input"),
    );
  }
  assert.equal(seen.length, 1);
});

test("nobody edits or deletes: both are refused without a request", async () => {
  const { adapter, seen } = setup(() => json([saved]));
  await assert.rejects(adapter.delete({ discussionId: "A", commentId: id }), code("forbidden"));
  await assert.rejects(
    adapter.update({
      discussionId: "A",
      commentId: id,
      draft: { body: { source: { value: "x", mimeType: "text/plain" } } },
    }),
    code("forbidden"),
  );
  assert.equal(seen.length, 0);
});

test("failures become Thread Spool errors and are attempted once", async () => {
  const cases = [
    { status: 401, expected: "unauthenticated" },
    { status: 403, expected: "forbidden" },
    { status: 503, expected: "unavailable" },
  ];
  for (const { status, expected } of cases) {
    const { adapter, seen } = setup(() => json({ message: "no" }, status));
    await assert.rejects(adapter.getRoots(page), code(expected));
    assert.equal(seen.length, 1);
  }
  const offline = setup(() => {
    throw new TypeError("Network unavailable");
  });
  await assert.rejects(offline.adapter.getRoots(page), code("unavailable"));
});

test("a cancelled read stays an abort", async () => {
  const controller = new AbortController();
  const { adapter } = setup(
    (_url, init) =>
      new Promise((_resolve, reject) =>
        init.signal?.addEventListener("abort", () => reject(controller.signal.reason)),
      ),
  );

  const reading = adapter.getRoots({ ...page, signal: controller.signal });
  await new Promise((resolve) => setTimeout(resolve, 0));
  controller.abort(new DOMException("Cancelled", "AbortError"));

  await assert.rejects(reading, (error: unknown) => (error as Error).name === "AbortError");
});

test("the viewer is a guest who may post and reply and nothing more", async () => {
  const { adapter } = setup(() => json([]));
  const viewer = await adapter.getViewer({ discussionId: "A" });

  assert.deepEqual(viewerSchema.parse(viewer), viewer);
  assert.deepEqual(viewer, {
    id: null,
    permissions: {
      canComment: true,
      canReply: true,
      canEditOwn: false,
      canEditAny: false,
      canDeleteOwn: false,
      canDeleteAny: false,
    },
  });
});

test("the validating wrapper accepts what the adapter returns", async () => {
  const { adapter } = setup(withCount([row], 1));
  const checked = validateThreadSpoolAdapter(adapter);
  assert.equal((await checked.getRoots(page)).items.length, 1);
  assert.equal((await checked.getViewer({ discussionId: "A" })).id, null);
});
