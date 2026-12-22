# Mock adapter

This private package is an in-memory `ThreadSpoolAdapter` for development and demos. The
[workbench](../../apps/workbench/README.md), the demo on the docs site and the library's
[behavior tests](../thread-spool/test/behavior/) use it, each with its own data.

## How to use

```ts
import { buildTree, createMockAdapter, thread } from "@thread-spool/mock-adapter";

const alice = { kind: "authenticated", id: "alice", displayName: "Alice" } as const;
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

- `seed` runs once for each discussion, on its first read. To reset the data, create a
  new adapter.
- `viewer` runs on every request, so the viewer can change. Return `null` for a guest.
- `run` wraps each request. Use it to add delays, failures or logging.

The options are documented in [adapter.ts](src/adapter.ts).

## Limits

- Permissions are fixed. Anyone can comment. Signed-in viewers can change their own
  comments for one hour, and moderators can always change any comment.
- `renderMarkdown` escapes raw HTML and rejects unsafe links, but it is not a sanitizer
  for real user content.
- The package has no build step and exports TypeScript. The library's source
  must never import it.

## How to check

From the repository root:

```bash
pnpm build
pnpm --filter @thread-spool/mock-adapter check
pnpm test:unit test/behavior
```
