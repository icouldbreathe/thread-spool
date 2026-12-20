---
title: Getting started
description: Install Thread Spool and render your first discussion.
---

## Install

```bash
pnpm add @icouldbreathe/thread-spool react react-dom
```

The package is ESM only. React and React DOM are peers (`>=19.2`). React Query is
an internal dependency; you do not create or supply its client.

## Render a discussion

Wrap your application or comment view with `ThreadSpoolProvider`, supplying your
`ThreadSpoolAdapter` implementation and session details:

```tsx
import "@icouldbreathe/thread-spool/style.css";
import { ThreadSpoolProvider, ThreadSpool, type ThreadSpoolSession } from "@icouldbreathe/thread-spool";
import { adapter } from "./myAdapter";

export function Comments({
  discussionId,
  session,
  discussionOwnerId,
}: {
  discussionId: string;
  session?: ThreadSpoolSession;
  discussionOwnerId?: string;
}) {
  return (
    <ThreadSpoolProvider adapter={adapter} session={session} config={{ allowAnonymous: true }}>
      <ThreadSpool discussionId={discussionId} discussionOwnerId={discussionOwnerId} />
    </ThreadSpoolProvider>
  );
}
```

Each mounted provider owns one stable cache. To change backend or tenant, remount
the provider with a new React `key`; session changes keep the loaded comments and
select the new session's viewer.

The library ships no concrete backend adapter. The
[Supabase example](https://github.com/icouldbreathe/thread-spool/tree/main/examples/supabase)
is a complete starting point, with its database schema, adapter and setup steps.

## Style it

The default palette follows the standard `color-scheme`, so a dark page needs only:

```css
:root {
  color-scheme: dark;
}
```

Set your own colours on the discussion root:

```css
.thread-spool-root {
  --thread-spool-accent: light-dark(#8250df, #c4a7ff);
}
```

See the [example palettes](/styling/palettes/) to copy, and the
[styling reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/styling.md)
for every input.

## Server-side rendering

The library is safe to import and render during SSR. The server renders a loading
skeleton without calling the adapter; comments and the viewer load in the browser
after hydration. Supply matching discussion, session, configuration and
presentation inputs for the server and the initial browser render.

Content SSR is deferred: there is no public prefetch, initial-state or cache-hydration
API. See the
[rendering reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/rendering.md)
for lifecycle details.

## Unfinished input

Unfinished comment, reply and edit input stays in memory. Reloading the page or
unmounting a form discards it, and nothing is saved to browser storage. Recoverable
submission failures keep the current input.

## Next steps

- [Write an adapter](/guides/writing-an-adapter/) to connect your own backend.
- Read the [configuration guide](/guides/configuration/) for every option on the provider and the discussion.
- Extend the [Supabase example](/guides/extending-the-supabase-example/) with sign-in, editing and more.
