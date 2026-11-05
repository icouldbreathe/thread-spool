---
title: Framework-neutral prefetch state with internal cache ownership
type: decision
id: ADR-0006
status: superseded
date: "2026-10-24"
supersedes: null
superseded_by:
  - ADR-0011
---

# Decision 0006: Framework-neutral prefetch state with internal cache ownership

## Status and scope

Superseded on 2026-10-28 by
[ADR-0011](0011-internal-cache-and-browser-loading.md), which retains internal
cache ownership and replaces the public prefetch/initial-state direction with
browser content loading and skeleton server rendering. The original decision
and rationale below are preserved as history.

Approved on 2026-10-24. This records the framework-neutral prefetch/state choice
and internal cache ownership.

This changes architecture/implementation choices, not the model, policy or
mutation decisions preserved by ADR-0002, ADR-0003 and ADR-0004.

## Context

Requiring hosts to create a React Query client, prefetch and render from that
cache, and transfer its dehydrated state exposes a specific cache implementation
to hosts using other libraries. Framework-neutral initial discussion data lets
another framework client consume it without a React dependency.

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

Remove public host-supplied `QueryClient` integration. Keep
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

## Evidence and related decisions

- [Content SSR reference](https://github.com/icouldbreathe/thread-spool/blob/f440bcf08f4835d972fe2796c8f9f41ee271689c/docs/development/reference/rendering.md#content-ssr)
- [Prefetch source](https://github.com/icouldbreathe/thread-spool/blob/f440bcf08f4835d972fe2796c8f9f41ee271689c/packages/thread-spool/src/react/client/ssr/prefetchThreadSpool.ts)
- [Original prefetch rationale](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/package-extraction/phase-05-ssr-browser-service-hardening.md#implementation-decisions)
- [Public SSR checks](../../../apps/workbench/tests/package-ssr.mjs)
- [Package dependency decision](0008-package-delivery.md)

Apply this choice through a scoped proposal/task in the contribution workflow,
coordinating source, declarations, manifests, tests, examples and descriptive
documentation. Historical rationale is preserved in the pinned evidence above.
