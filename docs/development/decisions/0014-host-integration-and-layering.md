---
title: Host integration and layering
type: decision
id: ADR-0014
status: approved
date: "2026-11-03"
supersedes:
  - ADR-0005
superseded_by: null
---

# Decision 0014: Host integration and layering

Approved on 2026-11-03. Supersedes
[ADR-0005](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0005-host-integration-and-layering.md).

## Context

Backend choice, authentication and routing differ between hosts. Domain contracts
can be shared across frameworks, while reactive state and presentation depend
on the framework. These are useful source boundaries without necessarily being
separate packages.

## Decision

Core owns framework-neutral domain models, validation, policy calculations,
errors and the adapter contract. It has no React, DOM or transport dependencies.
Adapters translate backend values and failures into that contract. The host owns
backend routes, authentication providers and tokens, redirects and session
lifecycle, supplying the adapter and session integration to the client.

The React client owns queries, collection loading, mutations and policy refresh.
Presentation owns rendering and customization, consuming client hooks and
contexts rather than transport APIs or TanStack Query directly. The client has
no UI dependency. Initial reply loading follows the bounded-read model in
[ADR-0013](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0013-comment-collections-and-mutation-consistency.md), replacing
client reply batching. Authorization, persistence and content sanitization remain
backend-authoritative.

The library ships as one React package. Other frameworks can reuse core and
adapters with their own client and presentation. A universal client and separate
layer packages are deferred until concrete consumers justify them.

## Consequences

Hosts perform explicit integration rather than relying on embedded host services.
Separating client and presentation allows either to evolve behind compatible
interfaces. One package avoids release coordination between layers, while source
boundaries preserve future reuse. Sharing more client behavior could reduce
duplication across frameworks, but would introduce lifecycle abstractions before
a second implementation establishes what is common.
