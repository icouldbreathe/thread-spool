---
title: Host-owned integration and framework-specific client layers
type: decision
id: ADR-0005
status: superseded
date: "2026-10-24"
supersedes: null
superseded_by:
  - ADR-0014
---

# Decision 0005: Host-owned integration and framework-specific client layers

## Status and scope

Superseded on 2026-11-03 by
[ADR-0014](0014-host-integration-and-layering.md).
The original decision and rationale below are preserved as history.

Approved on 2026-10-24. This records integration and dependency choices without
requiring a package split or another framework implementation.

## Context

The original UI depended on a particular host's configuration, routes,
authentication and styling. Extracting reusable modules requires explicit seams
for those concerns, without publishing a package for every source directory.

## Decision

Keep framework-neutral domain models, validation, policy calculations and the
`ThreadSpoolAdapter` contract in core. Core imports no React, DOM API or network
transport logic. Optional transport adapters implement that contract and
normalize backend values/errors before they enter client state.

The host owns authentication providers, tokens, redirects, session lifecycle and
backend routes. Supply the adapter, minimal session signals and generic auth
callbacks to the framework client. Do not embed Supabase, Astro, Nano Stores,
fixed endpoints or host configuration into the React layers.

Keep React client state separate from React presentation. The client owns query
integration, mutations, policy refresh and reply batching; it imports no UI.
Presentation consumes client hooks/contexts rather than transport or React
Query directly. Presentation customization types remain in the UI layer.

Publish one React package for the first release. Source separation permits
later client/UI reuse but does not require separately published core, adapter,
client and UI packages for the first release.

Core contracts and backend adapters are reusable by another framework. React
hooks, contexts and UI are framework-specific implementations, not a universal
client. A future Svelte client/UI would reuse core and adapters and implement
its own reactivity/presentation. Extract additional shared behavior only when
the second implementation demonstrates the need. This decision commits to no
new framework implementation or universal state engine.

## Alternatives and consequences

Retaining host imports makes extraction shallow and restricts integrations.
Publishing every layer immediately adds dependency/release coordination before
a consumer needs it. A universal client would require speculative lifecycle
abstractions. Explicit internal seams preserve reuse and locality while keeping
the initial distribution small; hosts pay the concrete cost of implementing an
adapter and owning authentication integration.

## Evidence and related decisions

- [Layer map](../ARCHITECTURE.md#layer-responsibilities)
- [Host integration contract](../reference/integration.md)
- [Completed host extraction](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/package-extraction/phase-03-host-integration-extraction.md)
- [Workspace package boundaries](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/workspace-consumer/plan.md#decisions)
- [Framework-neutral prefetch decision](0006-prefetch-and-initial-state.md)
