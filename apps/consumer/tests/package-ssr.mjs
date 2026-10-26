import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { QueryClient } from "@tanstack/react-query";
import * as library from "@icouldbreathe/thread-spool";
const { ThreadSpool, ThreadSpoolProvider, prefetchThreadSpoolQueries } = library;

assert.equal(typeof window, "undefined");
assert.equal(typeof document, "undefined");
assert.equal(typeof localStorage, "undefined");
assert.deepEqual(Object.keys(library).sort(), [
  "OperationError",
  "ThreadSpool",
  "ThreadSpoolAdapterProvider",
  "ThreadSpoolProvider",
  "createLegacyThreadSpoolAdapter",
  "prefetchThreadSpoolQueries",
  "useThreadSpoolAdapter",
  "useThreadSpoolConfig",
  "useThreadSpoolSession",
]);
assert(import.meta.resolve("@icouldbreathe/thread-spool/style.css").endsWith("/dist/style.css"));

const calls = [];
const comment = (id, parentId, text, rendered = true) => ({
  comment: {
    id, parentId,
    author: { type: "guest", displayName: "Packed author" },
    body: {
      source: { value: text, mimeType: "text/plain" },
      ...(rendered ? { rendered: { value: `<p>${text}</p>`, mimeType: "text/html" } } : {}),
    },
    timestamps: { createdAt: "2026-10-23T00:00:00Z" },
  },
  directReplyCount: parentId ? 0 : 2,
});
const page = comments => ({ comments, page: 1, totalPages: 1 });
const adapter = {
  list: async () => { calls.push("list"); return page([comment("root", null, "Packed root content")]); },
  listFirstRepliesBatch: async ({ parentIds }) => {
    calls.push("batch");
    assert.deepEqual(parentIds, ["root"]);
    return { root: page([
      comment("reply", "root", "Packed reply content"),
      comment("plain-reply", "root", "<strong>Literal source</strong>", false),
    ]) };
  },
  getViewerCommentPolicy: async () => {
    calls.push("policy");
    return { identity: null, canModerate: false, editWindowSeconds: 300 };
  },
  create: async () => { throw new Error("Unexpected mutation"); },
  update: async () => { throw new Error("Unexpected mutation"); },
  delete: async () => { throw new Error("Unexpected mutation"); },
};
const props = { adapter, discussionId: "packed-ssr", sessionKey: null };
const render = queryClient => renderToString(createElement(ThreadSpool, { ...props, queryClient }));
const loading = render(new QueryClient());
assert(loading.includes("Loading comments.."));
assert.deepEqual(calls, [], "Loading SSR must not fetch");

const queryClient = new QueryClient();
await prefetchThreadSpoolQueries(queryClient, props);
assert.deepEqual([...calls].sort(), ["batch", "list", "policy"]);
const prefetchCalls = [...calls];
const seeded = render(queryClient);
for (const text of ["Packed author", "Packed root content", "Packed reply content"]) assert(seeded.includes(text));
assert(!seeded.includes("Loading comments.."));
assert(seeded.includes("&lt;strong&gt;Literal source&lt;/strong&gt;"), "Source-only markup must be escaped");
assert(!seeded.includes("<strong>Literal source</strong>"), "Source-only markup must not become HTML");
// Also exercise the external-provider and package-owned QueryClient modes.
const provider = renderToString(createElement(ThreadSpoolProvider, { ...props, queryClient },
  createElement(ThreadSpool, { discussionId: props.discussionId })));
assert(provider.includes("Packed root content"));
assert(renderToString(createElement(ThreadSpool, props)).includes("Loading comments.."));
assert.deepEqual(calls, prefetchCalls, "SSR render must not fetch");
queryClient.clear();
console.log(`Public stylesheet resolution, loading/seeded SSR and provider modes passed on Node ${process.versions.node}.`);

const originalFailure = new library.OperationError("forbidden", { cause: new Error("SSR backend detail") });
const failedClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
await assert.rejects(prefetchThreadSpoolQueries(failedClient, {
  ...props,
  adapter: { ...adapter, list: async () => { throw originalFailure; } },
}), error => error === originalFailure);
failedClient.clear();
