import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import * as library from "@icouldbreathe/thread-spool";

const { ThreadSpool, ThreadSpoolProvider } = library;

assert.equal(typeof window, "undefined");
assert.equal(typeof document, "undefined");
assert.equal(typeof localStorage, "undefined");

assert.deepEqual(Object.keys(library).sort(), [
  "ThreadSpool",
  "ThreadSpoolAdapterProvider",
  "ThreadSpoolError",
  "ThreadSpoolProvider",
  "isThreadSpoolErrorCode",
  "normalizeThreadSpoolError",
  "useThreadSpoolAdapter",
  "useThreadSpoolConfig",
  "useThreadSpoolSession",
]);

assert(import.meta.resolve("@icouldbreathe/thread-spool/style.css").endsWith("/dist/style.css"));

// React Server Components frameworks need the directive on the React module. Without it
// on the root entry and `./schema`, server code can call what they export.
const read = (url) => readFileSync(new URL(url), "utf8");
const isClient = (url) => read(url).startsWith('"use client";');
const root = import.meta.resolve("@icouldbreathe/thread-spool");

assert(isClient(new URL("./client.js", root)));
assert(!isClient(root));
assert(!isClient(import.meta.resolve("@icouldbreathe/thread-spool/schema")));
assert(!read(root).includes('from "react"'), "The root entry must not load React itself");

const calls = [];

const unreachable = (method) => () => {
  calls.push(method);
  throw new Error(`Unexpected adapter call during SSR: ${method}`);
};

const adapter = Object.fromEntries(
  ["getRoots", "getReplies", "getViewer", "create", "update", "delete"].map((method) => [
    method,
    unreachable(method),
  ]),
);

const props = { adapter, discussionId: "packed-ssr", session: { sessionKey: null, user: null } };

const direct = renderToString(createElement(ThreadSpool, props));

const provider = renderToString(
  createElement(
    ThreadSpoolProvider,
    { adapter, session: props.session },
    createElement(ThreadSpool, { discussionId: props.discussionId }),
  ),
);

for (const html of [direct, provider]) {
  assert(html.includes("Loading comments"));
  assert(html.includes("Comments"));
  assert(!html.includes("No comments yet."));
}

assert.equal(direct, provider, "Both integration modes render matching skeleton markup");
assert.deepEqual(calls, [], "Server rendering must not invoke the adapter");

console.log(
  `Public exports, stylesheet resolution and skeleton SSR in both provider modes passed on Node ${process.versions.node}.`,
);
