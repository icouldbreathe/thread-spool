# Thread Spool

Thread Spool is a React library for rendering and managing threaded comment discussions. It provides an embeddable comment interface designed to be independent of specific backends, authentication providers, and application frameworks.

> **Note**: Thread Spool is currently in active pre-release development. Public APIs and package boundaries may change prior to a stable 1.0 release.

## Overview

Thread Spool separates comment presentation from data fetching and backend mechanics:

- **Host Agnostic**: Backends integrate through a typed `ThreadSpoolAdapter` contract. The library makes no assumptions about database schemas, API routes, or auth systems.
- **Layer Separation**: Pure domain types and validation (`src/core/`) remain framework-neutral, while React client logic (`src/react/client/`) and presentation components (`src/react/ui/`) remain decoupled.
- **Threaded Discussions**: Supports hierarchical threads, pagination, batch reply fetching, and optimistic UI affordances.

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
import { ThreadSpoolProvider, ThreadSpool, type DiscussionAuthorIdentity } from "@icouldbreathe/thread-spool";
import { adapter } from "./myAdapter";

export function Comments({
  discussionId,
  currentUser,
  authorIdentity
}: {
  discussionId: string;
  currentUser?: User;
  authorIdentity?: DiscussionAuthorIdentity;
}) {
  return (
    <ThreadSpoolProvider
      adapter={adapter}
      sessionKey={currentUser?.id ?? null}
      config={{ allowAnonymous: true }}
    >
      <ThreadSpool
        discussionId={discussionId}
        discussionAuthorIdentity={authorIdentity}
      />
    </ThreadSpoolProvider>
  );
}
```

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

### Draft Persistence

By default, the library persists in-progress form inputs to browser local storage scoped per discussion. You can control this behavior via the `draftsEnabled` configuration option in `ThreadSpoolProvider`:

```tsx
<ThreadSpoolProvider
  adapter={adapter}
  sessionKey={sessionKey}
  config={{ draftsEnabled: false }} // opt-out of draft persistence
>
  ...
</ThreadSpoolProvider>
```

This feature acts as a no-op during SSR and requires no special handling.

## Documentation & Contribution

- [Development guide](https://github.com/icouldbreathe/thread-spool/blob/main/DEVELOPMENT.md): Setup instructions, toolchain requirements, and verified scripts.
- [CONTRIBUTING.md](https://github.com/icouldbreathe/thread-spool/blob/main/CONTRIBUTING.md): Contribution guidelines, coding standards, and pull request checklist.
- [docs/](https://github.com/icouldbreathe/thread-spool/tree/main/docs): User and development documentation.
- [AGENTS.md](https://github.com/icouldbreathe/thread-spool/blob/main/AGENTS.md): Reading map and operating instructions for coding agents.
