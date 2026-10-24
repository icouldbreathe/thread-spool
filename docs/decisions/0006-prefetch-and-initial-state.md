---
title: Framework-neutral prefetch state with internal cache ownership
type: decision
id: ADR-0006
status: approved
date: "2026-10-24"
supersedes: null
superseded_by: null
---

# Decision 0006: Framework-neutral prefetch state with internal cache ownership

## Status and scope

Approved on 2026-10-24 as the next SSR interface direction, following the
maintainer's design discussion. Implementation is pending. The current public `queryClient` prop,
`prefetchThreadSpoolQueries` helper and React Query peer remain the shipped
contract until a follow-up implements the change and updates living docs.

This changes architecture/implementation choices, not the model, policy or
mutation decisions preserved by ADR-0002, ADR-0003 and ADR-0004.

## Context

Content SSR currently requires the host to create a React Query `QueryClient`,
prefetch through the package helper, render from that cache and transfer its
dehydrated state. This works, but exposes a specific caching implementation
even to hosts using another library. A future Svelte client should be able to
consume initial discussion data without a React dependency.

## Decision

Expose a Thread Spool-owned server prefetch function and initial-state input.
The function uses `ThreadSpoolAdapter` to fetch the initial root page, viewer
policy and relevant first reply pages. It returns serializable discussion state
described in framework-neutral types. Public function/prop names and exact
types will be finalized in the implementation design; examples from discussion
are not approved signatures.

The state contract describes domain data, its discussion/query context and
freshness information. It must not expose TanStack query keys, a `QueryClient`,
or TanStack's dehydrated-cache format under a renamed type. Package-owned
framework clients initialize their internal caches from this state before
rendering; subsequent mutations and refetches operate on those same caches.

The host calls prefetch before rendering and transfers the resulting state to
the browser through its framework's serialization facilities. The initial
server and browser renders must agree. Without initial state, preserve the
loading-skeleton path. Scope server work to the request; do not share viewer
policy across sessions or treat policy-bearing state as public shared content.
The implementation must define matching context, freshness, refresh and error
semantics and verify them rather than treating arbitrary data props as a cache.

Remove public host-supplied `QueryClient` integration in the follow-up. Keep
React Query as an internal React-client dependency; hosts need not install it
as a peer to use Thread Spool. Internal dependency/bundling choices must not
leak React Query types into the public declarations. This does not promise a
single installed copy across applications that independently use React Query.

Keep the prefetch contract independent of React and Svelte. Its implementation
must be usable on the server without loading React UI or browser services.
No Svelte client or additional package split is required by this record.

## Alternatives and consequences

1. **Keep the public query client.** Reuses standard TanStack hydration and host
   Devtools/configuration, but couples SSR consumers and public types to
   TanStack and lets host cache settings affect library behavior.
2. **Own prefetch/state (chosen).** Gives hosts a discussion-level interface
   and permits framework-specific caches. Thread Spool must maintain correct
   freshness, cache initialization and matching-render behavior.
3. **Own the default and add optional TanStack integration.** Supports advanced
   shared-client usage, but creates two public paths and ongoing version and
   packaging obligations. Defer until a real integration needs that access.

The library remains pre-release; prefer a clean interface change over shims.
Tests and examples must prove content SSR, client initialization and mutation
refresh with the new state. Replacing the cache library later still requires
preserving observable behavior, not just the state type.

## Evidence and follow-up

- [Shipped content SSR contract](../architecture/target-library.md#content-ssr)
- [Existing prefetch implementation](../../packages/thread-spool/src/react/client/ssr/prefetchThreadSpool.ts)
- [Original prefetch rationale](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/package-extraction/phase-05-ssr-browser-service-hardening.md#implementation-decisions)
- [Existing public SSR checks](../../apps/consumer/tests/package-ssr.mjs)
- [Dependency transition](0008-package-delivery.md)

Implementation must follow a scoped proposal/task in the contribution workflow and coordinated
changes to source, declarations, manifests, tests, examples and living
architecture/README guidance. Historical rationale remains available through
the pinned execution-record link above; consolidate completed work before retiring
its working documents.
