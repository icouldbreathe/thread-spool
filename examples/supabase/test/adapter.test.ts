import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { ThreadSpoolError } from "@icouldbreathe/thread-spool";
import { createSupabaseThreadSpoolAdapter } from "../src/adapter.ts";

const id = "00000000-0000-4000-8000-000000000001";

const view = {
  comment: {
    id,
    parentId: null,
    author: { type: "authenticated", id, displayName: "Owner" },
    body: {
      source: { value: "Text", mimeType: "text/plain" },
      rendered: { value: "<p>Text</p>", mimeType: "text/html" },
    },
    timestamps: { createdAt: "2026-01-01T00:00:00Z" },
  },
  directReplyCount: 1,
};

const node = { kind: "comment", view, replies: null };

const root = { items: [node], totalRootCount: 1, hasNextPage: false };

// The backend sends authors with `type`; the adapter returns them with `kind`.
const current = {
  ...view,
  comment: { ...view.comment, author: { kind: "authenticated", id, displayName: "Owner" } },
};
const currentNode = { kind: "comment", view: current, replies: null };
const currentRoot = { ...root, items: [currentNode] };

function setup(respond: (url: string, init: RequestInit) => Response | Promise<Response>) {
  const seen: { url: string; init: RequestInit }[] = [];

  const client = createClient("https://example.supabase.co", "sb_publishable_test", {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init = {}) => {
        const url = String(input);
        seen.push({ url, init });
        return respond(url, init);
      },
    },
  });

  return { adapter: createSupabaseThreadSpoolAdapter({ client }), seen, client };
}

const json = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), { status, headers: { "Content-Type": "application/json" } });

test("root and reply reads use scoped RPC inputs and return validated contract values", async () => {
  const { adapter, seen } = setup((url) =>
    json(url.endsWith("thread_spool_roots") ? root : { items: [node], continuation: "opaque" }),
  );

  assert.deepEqual(
    await adapter.getRoots({
      discussionId: "A",
      sortBy: "newest",
      page: 1,
      limit: 10,
      previewLimit: 3,
    }),
    currentRoot,
  );

  assert.deepEqual(
    await adapter.getReplies({ discussionId: "A", parentId: id, limit: 7, continuation: "cursor" }),
    { items: [currentNode], continuation: "opaque" },
  );
  assert.deepEqual(JSON.parse(String(seen[1].init.body)), {
    p_discussion_id: "A",
    p_parent_id: id,
    p_limit: 7,
    p_continuation: "cursor",
  });
});

test("writes send the backend's draft and the viewer uses the same identity", async () => {
  const policy = {
    viewerId: id,
    canModerate: false,
    editWindowSeconds: 900,
  };

  const { adapter, seen } = setup((url) =>
    json(
      url.endsWith("thread_spool_policy")
        ? policy
        : { data: url.endsWith("comments-write") && seen.length === 3 ? null : view },
    ),
  );

  const draft = {
    parentId: null,
    body: { source: { value: "Text", mimeType: "text/plain" } },
  };

  assert.deepEqual(await adapter.create({ discussionId: "A", draft }), {
    comment: current.comment,
  });
  assert.deepEqual(
    await adapter.update({ discussionId: "A", commentId: id, draft: { body: draft.body } }),
    { comment: current.comment },
  );
  await adapter.delete({ discussionId: "A", commentId: id });
  assert.deepEqual(await adapter.getViewer({ discussionId: "A" }), {
    id,
    permissions: {
      canComment: true,
      canReply: true,
      canEditOwn: true,
      canEditAny: false,
      canDeleteOwn: true,
      canDeleteAny: false,
    },
    limits: { editOwnWithinSeconds: 900, deleteOwnWithinSeconds: 900 },
  });

  assert.deepEqual(JSON.parse(String(seen[0].init.body)), {
    operation: "create",
    input: { discussionId: "A", draft: { ...draft, author: { type: "authenticated" } } },
  });

  await adapter.create({ discussionId: "A", draft: { ...draft, guestName: "Guest" } });
  assert.deepEqual(JSON.parse(String(seen[4].init.body)).input.draft.author, {
    type: "guest",
    displayName: "Guest",
  });
});

test("normalizes unusable cursors and server errors without hidden retries", async () => {
  const { adapter, seen } = setup(() =>
    json({ code: "PT400", message: "Invalid continuation", details: "invalid-continuation" }, 400),
  );

  await assert.rejects(
    adapter.getReplies({ discussionId: "A", parentId: id, limit: 15, continuation: "bad" }),
    (error: unknown) => error instanceof ThreadSpoolError && error.code === "invalid-continuation",
  );

  assert.equal(seen.length, 1);

  const failed = setup(() => json({ message: "temporary" }, 503));

  await assert.rejects(
    failed.adapter.getRoots({
      discussionId: "A",
      sortBy: "newest",
      page: 1,
      limit: 10,
      previewLimit: 3,
    }),
    (e: unknown) => e instanceof ThreadSpoolError && e.code === "unavailable",
  );

  assert.equal(failed.seen.length, 1);
});

test("Edge HTTP errors carry operation kinds and writes are attempted once", async () => {
  const { adapter, seen } = setup(() =>
    json({ error: { kind: "forbidden", message: "Denied" } }, 403),
  );

  await assert.rejects(
    adapter.delete({ discussionId: "A", commentId: id }),
    (e: unknown) => e instanceof ThreadSpoolError && e.code === "forbidden",
  );

  assert.equal(seen.length, 1);

  const failed = setup(() => json({ error: { kind: "unavailable", message: "Unavailable" } }, 503));

  await assert.rejects(
    failed.adapter.delete({ discussionId: "A", commentId: id }),
    (e: unknown) => e instanceof ThreadSpoolError && e.code === "unavailable",
  );

  assert.equal(failed.seen.length, 1);
});

test("rejects malformed backend data instead of treating it as an empty collection", async () => {
  const { adapter } = setup(() =>
    json({ ...root, items: [{ kind: "comment", view: { comment: { id } }, replies: null }] }),
  );

  await assert.rejects(
    adapter.getRoots({
      discussionId: "A",
      sortBy: "newest",
      page: 1,
      limit: 10,
      previewLimit: 3,
    }),
  );
});

test("forwards cancellation and preserves aborts as aborts", async () => {
  const controller = new AbortController();

  const { adapter, seen } = setup(
    (_url, init) =>
      new Promise((_resolve, reject) =>
        init.signal?.addEventListener("abort", () => reject(controller.signal.reason), {
          once: true,
        }),
      ),
  );

  const read = adapter.getReplies({
    discussionId: "A",
    parentId: id,
    limit: 15,
    signal: controller.signal,
  });

  await new Promise((resolve) => setTimeout(resolve, 0));
  controller.abort(new DOMException("Cancelled", "AbortError"));

  await assert.rejects(read, (e: unknown) => e instanceof DOMException && e.name === "AbortError");

  assert.equal(seen[0].init.signal, controller.signal);
});

test("a write started before a session switch keeps its original bearer", async () => {
  const other = "00000000-0000-4000-8000-000000000002";
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = (sub: string) =>
    `${Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub, exp })).toString("base64url")}.${Buffer.from("test-signature").toString("base64url")}`;
  let writeBearer: string | null = null;

  const { adapter, client } = setup((url, init) => {
    const bearer = new Headers(init.headers).get("authorization");
    if (url.includes("/auth/v1/user"))
      return json({
        id: bearer?.includes(token(other)) ? other : id,
        aud: "authenticated",
        app_metadata: {},
        user_metadata: {},
        created_at: "2026-01-01T00:00:00Z",
      });
    writeBearer = bearer;
    return json({ data: view });
  });

  assert.equal(
    (await client.auth.setSession({ access_token: token(id), refresh_token: "test-refresh" }))
      .error,
    null,
  );

  const saving = adapter.create({
    discussionId: "A",
    draft: {
      parentId: null,
      body: { source: { value: "Text", mimeType: "text/plain" } },
    },
  });
  const switching = client.auth.setSession({
    access_token: token(other),
    refresh_token: "other-refresh",
  });
  await Promise.all([saving, switching]);

  assert.equal(writeBearer, `Bearer ${token(id)}`);
});

test("policy requested before a session switch belongs to the original session", async () => {
  const other = "00000000-0000-4000-8000-000000000002";
  const exp = Math.floor(Date.now() / 1000) + 3600;

  const token = (sub: string) =>
    `${Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub, exp })).toString("base64url")}.${Buffer.from("test-signature").toString("base64url")}`;

  const { adapter, client } = setup((url, init) => {
    const bearer = new Headers(init.headers).get("authorization");
    const actor = bearer === `Bearer ${token(other)}` ? other : id;
    return url.includes("/auth/v1/user")
      ? json({
          id: actor,
          aud: "authenticated",
          app_metadata: {},
          user_metadata: {},
          created_at: "2026-01-01T00:00:00Z",
        })
      : json({
          viewerId: actor,
          canModerate: false,
          editWindowSeconds: 900,
        });
  });

  await client.auth.setSession({ access_token: token(id), refresh_token: "first-refresh" });

  const reading = adapter.getViewer({ discussionId: "A" });
  const switching = client.auth.setSession({
    access_token: token(other),
    refresh_token: "other-refresh",
  });

  const [policy] = await Promise.all([reading, switching]);

  assert.equal(policy.id, id);
});

test("preserves cancellation while an Edge error body is still streaming", async () => {
  const controller = new AbortController();
  let parsing!: () => void;
  const started = new Promise<void>((resolve) => {
    parsing = resolve;
  });

  const { adapter } = setup(
    () =>
      new Response(
        new ReadableStream({
          start(stream) {
            parsing();
            controller.signal.addEventListener(
              "abort",
              () => stream.error(controller.signal.reason),
              { once: true },
            );
          },
        }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      ),
  );

  const deleting = adapter.delete({ discussionId: "A", commentId: id, signal: controller.signal });

  await started;
  await new Promise((resolve) => setTimeout(resolve, 0));

  const reason = new DOMException("Cancelled error body", "AbortError");
  controller.abort(reason);

  await assert.rejects(deleting, (error: unknown) => error === reason);

  const plain = setup(() => new Response("Denied", { status: 403 }));

  await assert.rejects(
    plain.adapter.delete({ discussionId: "A", commentId: id }),
    (error: unknown) => error instanceof ThreadSpoolError && error.code === "forbidden",
  );
});

test("preserves response validation for counts, timestamps, author unions and optional fields", async () => {
  const invalidViews = [
    { ...view, directReplyCount: -1 },
    { ...view, directReplyCount: 1.5 },
    { ...view, directReplyCount: Number.MAX_SAFE_INTEGER + 1 },
    { ...view, comment: { ...view.comment, id: "" } },
    { ...view, comment: { ...view.comment, author: { type: "unknown", displayName: "Owner" } } },
    {
      ...view,
      comment: { ...view.comment, body: { source: { value: "", mimeType: "text/plain" } } },
    },
    { ...view, comment: { ...view.comment, timestamps: { createdAt: "invalid" } } },
    {
      ...view,
      comment: { ...view.comment, timestamps: { createdAt: "2026-01-01", updatedAt: null } },
    },
  ];
  for (const invalid of invalidViews) {
    const { adapter } = setup(() => json({ ...root, items: [{ ...node, view: invalid }] }));
    await assert.rejects(
      adapter.getRoots({
        discussionId: "A",
        sortBy: "newest",
        page: 1,
        limit: 10,
        previewLimit: 3,
      }),
    );
  }
  for (const invalid of [
    { ...root, totalRootCount: -1 },
    { ...root, hasNextPage: 1 },
  ]) {
    const { adapter } = setup(() => json(invalid));
    await assert.rejects(
      adapter.getRoots({
        discussionId: "A",
        sortBy: "newest",
        page: 1,
        limit: 10,
        previewLimit: 3,
      }),
    );
  }
  const guest = {
    ...view,
    comment: {
      ...view.comment,
      author: { type: "guest", displayName: "Guest" },
      body: { source: { value: "Text", mimeType: "text/plain" } },
      timestamps: { createdAt: "2026-01-01" },
    },
  };
  const deleted = {
    kind: "tombstone",
    id,
    parentId: null,
    directReplyCount: 1,
    replies: { items: [{ ...node, view: guest }], continuation: null },
  };
  const { adapter } = setup(() =>
    json({ ...root, items: [{ ...deleted, extra: "strip this" }], extra: "strip this" }),
  );
  const tombstone = {
    kind: "tombstone",
    view: { tombstone: { id, parentId: null }, directReplyCount: 1 },
    replies: {
      items: [
        {
          ...currentNode,
          view: {
            ...guest,
            comment: { ...guest.comment, author: { kind: "guest", displayName: "Guest" } },
          },
        },
      ],
      continuation: null,
    },
  };
  assert.deepEqual(
    await adapter.getRoots({
      discussionId: "A",
      sortBy: "newest",
      page: 1,
      limit: 10,
      previewLimit: 3,
    }),
    { ...root, items: [tombstone] },
  );
});

test("accepts nested replies beyond the former arbitrary decoding limit", async () => {
  function nested(depth: number, leaf: object = node): unknown {
    let branch: unknown = leaf;
    for (let level = 0; level < depth; level++)
      branch = { ...leaf, replies: { items: [branch], continuation: null } };
    return { ...root, items: [branch] };
  }
  const allowed = setup(() => json(nested(32)));
  assert.deepEqual(
    await allowed.adapter.getRoots({
      discussionId: "A",
      sortBy: "newest",
      page: 1,
      limit: 10,
      previewLimit: 3,
    }),
    nested(32, currentNode),
  );
  const deeper = setup(() => json(nested(33)));
  assert.deepEqual(
    await deeper.adapter.getRoots({
      discussionId: "A",
      sortBy: "newest",
      page: 1,
      limit: 10,
      previewLimit: 3,
    }),
    nested(33, currentNode),
  );
});

test("maps backend-specific kinds before shared HTTP fallbacks", async () => {
  const cases = [
    { code: "PT400", status: 400, kind: "invalid-input" },
    { code: "22P02", status: 400, kind: "invalid-input" },
    { code: "PT401", status: 401, kind: "unauthenticated" },
    { code: "PT403", status: 403, kind: "forbidden" },
    { code: "42501", status: 403, kind: "forbidden" },
    { code: "PT404", status: 404, kind: "not-found" },
    { code: "", status: 429, kind: "rate-limited" },
    { code: "", status: 503, kind: "unavailable" },
    { code: "PT403", status: 400, kind: "forbidden" },
    { code: "PT400", status: 403, kind: "invalid-input" },
  ];
  for (const { code, status, kind } of cases) {
    const { adapter } = setup(() => json({ code, message: "server error" }, status));
    await assert.rejects(
      adapter.getReplies({ discussionId: "A", parentId: id, limit: 15 }),
      (error: unknown) => error instanceof ThreadSpoolError && error.code === kind,
    );
  }
});

test("Edge error mapping preserves the original SDK error and trusts only canonical messages", async () => {
  for (const canonical of [true, false]) {
    const payload = canonical
      ? { kind: "forbidden", message: "Safe denial" }
      : { message: "Private backend diagnostic" };
    const { adapter } = setup(() => json({ error: payload }, 403));
    await assert.rejects(adapter.delete({ discussionId: "A", commentId: id }), (error: unknown) => {
      if (!(error instanceof ThreadSpoolError)) return false;
      assert.equal(error.code, "forbidden");
      assert.equal(error.userMessage, canonical ? "Safe denial" : undefined);
      assert(error.cause instanceof Error);
      assert("context" in error.cause && error.cause.context instanceof Response);
      assert.equal(error.cause.context.status, 403);
      return true;
    });
  }
});

test("RPC connectivity failures remain unavailable without retrying", async () => {
  const { adapter, seen } = setup(() => {
    throw new TypeError("Network unavailable");
  });
  await assert.rejects(
    adapter.getReplies({ discussionId: "A", parentId: id, limit: 15 }),
    (error: unknown) => error instanceof ThreadSpoolError && error.code === "unavailable",
  );
  assert.equal(seen.length, 1);
});
