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
pnpm add @icouldbreathe/thread-spool
```

## Basic Usage

Wrap your application or comment view with `ThreadSpoolProvider`, supplying your `ThreadSpoolAdapter` implementation and session details:

```tsx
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

## Documentation & Contribution

- [DEVELOPMENT.md](DEVELOPMENT.md): Setup instructions, toolchain requirements, and verified scripts.
- [CONTRIBUTING.md](CONTRIBUTING.md): Contribution guidelines, coding standards, and pull request checklist.
- [docs/](docs/): Architectural specifications, decision records, and technical documentation.
- [AGENTS.md](AGENTS.md): Operating instructions and boundary rules for coding agents.
