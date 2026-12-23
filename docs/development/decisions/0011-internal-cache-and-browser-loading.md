---
title: Internal cache ownership and browser content loading
type: decision
id: ADR-0011
status: approved
date: "2026-10-28"
supersedes:
  - ADR-0006
superseded_by: null
---

# Decision 0011: Internal cache ownership and browser content loading

## Status and scope

Approved on 2026-10-28. This supersedes
[ADR-0006](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0006-prefetch-and-initial-state.md) in full, retaining its internal
cache ownership while replacing its public prefetch and initial-state contract.
Delivery is tracked in [issue #20](https://github.com/icouldbreathe/thread-spool/issues/20).

## Context

The existing public query-client integration exposes cache infrastructure to
hosts. ADR-0006 proposed replacing it with framework-neutral prefetch and
serializable initial state, which would require context matching, freshness,
hydration and state-transfer contracts. No concrete host requirement currently
justifies that additional public surface. Browser loading supports the chosen
comment-section scope with a smaller integration contract.

## Decision

- Keep the TanStack QueryClient internal. Hosts do not supply or manage Thread
  Spool's client. Retain React Query as an internal React-client dependency;
  hosts need not install it as a peer, and public declarations must not expose
  TanStack cache types.
- Remove the public prefetch helper and public cache-injection integration.
  Do not introduce a replacement initial-state, hydration or prefetch API.
- Defer content SSR. Server rendering produces the loading skeleton; the
  browser fetches comments through the adapter and manages subsequent
  interactions. Preserve server-safe rendering and matching initial
  server/browser markup before browser data loading.
- Preserve backend authority and the adapter boundary. Authentication,
  permissions, validation and persistence remain server-authoritative behind
  the adapter; the host continues to own authentication/session integration
  under ADR-0014. Ongoing UI rendering and interaction stay in the client.
- Reconsider public cache integration, prefetch or content SSR only when a
  concrete host requirement warrants a new decision. Do not add speculative
  extension points for that possibility.

Internal cache ownership alone does not select cache topology or establish
instance isolation. Those implementation choices must satisfy the applicable
discussion lifecycle contract. This decision does not select new pagination,
batching or draft-persistence behavior.

Devtools does not inherently require public client injection. Context-based
access depends on provider placement and packaging; this record does not
promise a host Devtools integration or a single shared TanStack installation.

## Alternatives and consequences

- **Framework-neutral prefetch and initial state:** enables content SSR without
  exposing TanStack, but adds public state, freshness and hydration contracts.
  Defer until a concrete host needs it.
- **Public QueryClient injection:** enables host cache management but couples
  the library interface to TanStack and host cache behavior. Remove it.
- **Internal cache with browser content loading (chosen):** reduces the public
  integration surface. Comments are absent from server-rendered HTML and appear
  only after browser JavaScript and reads complete. Non-JavaScript access and
  consumers that do not execute JavaScript receive the skeleton.

This is a pre-release clean break; no compatibility shim is required solely for
the removed interfaces. Implementation must coordinate exports, declarations,
dependencies, examples, checks and living documentation. Verify skeleton SSR,
hydration, browser loading, mutation/refresh behavior and policy/session scoping.
Do not rewrite current-behavior reference docs ahead of implementation.

## References

- [ADR-0014: Host integration and layering](0014-host-integration-and-layering.md)
- [ADR-0003: Viewer policy and authority](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0003-viewer-policy-and-authority.md)
- [ADR-0008: Package delivery](https://github.com/icouldbreathe/thread-spool/blob/d86c607f76022928f9616b1b5bc756b9645770e9/docs/development/decisions/0008-package-delivery.md)
- [Rendering reference](../reference/rendering.md)
- [Integration reference](../reference/integration.md)
