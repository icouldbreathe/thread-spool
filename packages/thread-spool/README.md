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
pnpm add @icouldbreathe/thread-spool react react-dom @tanstack/react-query
```

The package is ESM only. Import its stylesheet explicitly as shown below.
React Query is a peer (`^5.102.8`); the package can create its own QueryClient or
reuse one supplied by your application. Devtools belong to the host application.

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

### Content SSR

By default, without a seeded cache, the server renders a loading skeleton and the client fetches on mount.

For full content SSR, you can warm the package's query cache on the server before rendering:

```tsx
import { QueryClient } from "@tanstack/react-query";
import { prefetchThreadSpoolQueries, ThreadSpool } from "@icouldbreathe/thread-spool";

const queryClient = new QueryClient();
await prefetchThreadSpoolQueries(queryClient, {
  adapter,
  discussionId: "my-discussion",
  sessionKey: null,
});
// renderToString(<ThreadSpool discussionId="my-discussion" adapter={adapter} queryClient={queryClient} />)
// dehydrate(queryClient) -> pass to the client -> hydrate
```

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

- [DEVELOPMENT.md](https://github.com/icouldbreathe/thread-spool/blob/main/DEVELOPMENT.md): Setup instructions, toolchain requirements, and verified scripts.
- [CONTRIBUTING.md](https://github.com/icouldbreathe/thread-spool/blob/main/CONTRIBUTING.md): Contribution guidelines, coding standards, and pull request checklist.
- [docs/](https://github.com/icouldbreathe/thread-spool/tree/main/docs): Architectural specifications, decision records, and technical documentation.
- [AGENTS.md](https://github.com/icouldbreathe/thread-spool/blob/main/AGENTS.md): Operating instructions and boundary rules for coding agents.
