# Thread Spool

Thread Spool is a React library for rendering and managing threaded comment discussions. It provides an embeddable comment interface designed to be independent of specific backends, authentication providers, and application frameworks.

> **Note**: Thread Spool is currently in active pre-release development. Public APIs and package boundaries may change prior to a stable 1.0 release.

## Overview

Thread Spool separates comment presentation from data fetching and backend mechanics:

- **Host Agnostic**: Backends integrate through a typed `ThreadSpoolAdapter` contract. The library makes no assumptions about database schemas, API routes, or auth systems.
- **Layer Separation**: Pure domain types and validation (`src/core/`) remain framework-neutral, while React client logic (`src/react/client/`) and presentation components (`src/react/ui/`) remain decoupled.
- **Threaded Discussions**: Supports numbered roots, bounded direct-reply previews, explicit nested expansion, and policy-derived UI affordances.

## Installation

```bash
pnpm add @icouldbreathe/thread-spool react react-dom
```

The package is ESM only. Import its stylesheet explicitly as shown below.
React and React DOM are peers (`>=19.2`). React Query is an internal runtime
dependency; hosts do not create or supply its client. Each mounted provider owns
one stable cache, shared by the sections beneath it. Separate providers have
separate caches. To change backend or tenant, remount the provider with a new
React `key`; session changes retain comments and select session-scoped policy.

## Basic Usage

Wrap your application or comment view with `ThreadSpoolProvider`, supplying your `ThreadSpoolAdapter` implementation and session details:

```tsx
import "@icouldbreathe/thread-spool/style.css";
import { ThreadSpoolProvider, ThreadSpool, type DiscussionOwner, type ThreadSpoolSession } from "@icouldbreathe/thread-spool";
import { adapter } from "./myAdapter";

export function Comments({
  discussionId,
  session,
  discussionOwner
}: {
  discussionId: string;
  session?: ThreadSpoolSession;
  discussionOwner?: DiscussionOwner;
}) {
  return (
    <ThreadSpoolProvider
      adapter={adapter}
      session={session}
      config={{ allowAnonymous: true }}
    >
      <ThreadSpool
        discussionId={discussionId}
        discussionOwner={discussionOwner}
      />
    </ThreadSpoolProvider>
  );
}
```

## Styling

The discussion takes its colours from root-level `--thread-spool-*` properties.
The default palette follows the standard `color-scheme`, so a dark page needs only:

```css
:root {
  color-scheme: dark;
}
```

Set your own colours on the discussion root, in ordinary CSS:

```css
.thread-spool-root {
  --thread-spool-accent: light-dark(#8250df, #c4a7ff);
}
```

See the [styling reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/styling.md)
for every input and the contrast the default palette meets, and the
[user documentation](https://github.com/icouldbreathe/thread-spool/tree/main/docs/user)
for example palettes to copy.

## Server-Side Rendering (SSR)

The library is safe to import and render during SSR.

The server renders a loading skeleton without calling the adapter. Comments
and viewer policy load in the browser after hydration. Supply matching discussion,
session/viewer, configuration and presentation inputs for the server and initial
browser render. Both self-contained and surrounding-provider modes follow this
behavior.

Content SSR is deferred. There is no public prefetch, initial-state, cache-injection
or cache-hydration API. See the [rendering reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/rendering.md)
for browser lifecycle and verification details.

### Unfinished Input

Unfinished comment, reply and edit input stays in memory. Reloading the page or
unmounting a form discards its unfinished changes; edit forms initialize from the
comment's source when opened. The library does not save or restore input or guest
names in browser storage. Existing saved entries are left untouched and ignored.

Recoverable submission failures retain the current input. For rendering and
lifecycle details, see the [rendering reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/rendering.md#unfinished-input).

## Documentation & Contribution

- [Development guide](https://github.com/icouldbreathe/thread-spool/blob/main/DEVELOPMENT.md): Setup instructions, toolchain requirements, and verified scripts.
- [CONTRIBUTING.md](https://github.com/icouldbreathe/thread-spool/blob/main/CONTRIBUTING.md): Contribution guidelines, coding standards, and pull request checklist.
- [docs/](https://github.com/icouldbreathe/thread-spool/tree/main/docs): User and development documentation.
- [AGENTS.md](https://github.com/icouldbreathe/thread-spool/blob/main/AGENTS.md): Reading map and operating instructions for coding agents.

The library ships no concrete backend adapter. For a complete host integration,
see the private [Supabase example](https://github.com/icouldbreathe/thread-spool/tree/main/examples/supabase), which
requires the companion backend's RPCs and Edge Function.
