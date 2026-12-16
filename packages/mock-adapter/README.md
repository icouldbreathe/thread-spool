# Mock adapter

This private package is an in-memory `ThreadSpoolAdapter` for development and
demos. The [Storybook workbench](../../apps/workbench/README.md) and the docs site
demo share it, each supplying its own data and controls. It is never published,
and the library never imports it.

## How it works

The package exports its TypeScript source, so Vite, TypeScript and Node's test
runner load it directly, with no build step. It depends on
`@icouldbreathe/thread-spool` as a peer and development dependency, and on
markdown-it at runtime.

- [src/adapter.ts](src/adapter.ts) holds `createMockAdapter`, which implements
  the adapter contract over the store.
- [src/store.ts](src/store.ts) holds the comment store, which is internal.
- [src/threads.ts](src/threads.ts) holds the seed helpers `thread`, `buildTree`
  and `ThreadSpec`, for hand-written threads with relative times.
- [src/markdown.ts](src/markdown.ts) holds `renderMarkdown`, which disables raw
  HTML, escaping it and rejecting unsafe link protocols, and links bare URLs
  and email addresses, so the mock renders safe HTML as a backend would ([ADR-0021](../../docs/development/decisions/0021-comment-domain-content-and-author-accounts.md)).

`seed(discussionId)` returns the comments, and optionally deleted ones, once per
discussion on its first read; the store clones them. `viewer()` returns the
account, and a moderator flag, or null for a guest, and is read on every request.
New and edited comments render Markdown drafts; plain-text drafts stay an escaped
paragraph. Permissions are fixed: anyone may comment, signed-in viewers edit and
delete their own, moderators any, each within 3600 seconds.

## How to use

Pass the data and the viewer. `now` stamps writes, and `run` wraps each request,
which is where the workbench adds latency, holds and failures. By default `run`
only honours the abort signal.

```ts
import { buildTree, createMockAdapter, thread } from "@thread-spool/mock-adapter";

const threads = {
  welcome: thread({
    author: alice,
    ago: "2h",
    body: "Comments are **Markdown**.",
    replies: [thread({ author: { kind: "guest", displayName: "Sam" }, ago: "5m", body: "Nice!" })],
  }),
};
const createdAt = Date.now();

const adapter = createMockAdapter({
  // Ids are `<prefix>-<key>`, then each reply's place: welcome is "demo-welcome".
  seed: () => buildTree("demo", threads, createdAt),
  viewer: () => ({ account: alice }),
});
```

A new adapter starts again from the seed, so creating one is how to reset the data.

The adapter plugs into a discussion like any other, as the
[integration reference](../../docs/development/reference/integration.md) describes.

## How to check

From the repository root, after `pnpm build`:

```bash
pnpm --filter @thread-spool/mock-adapter check
pnpm --filter @thread-spool/mock-adapter test
```

`check` runs lint, typecheck against the built library types, and the tests.
