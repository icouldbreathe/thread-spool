---
title: One built-package consumer and independent archive verification
type: decision
id: ADR-0009
status: superseded
date: "2026-10-24"
supersedes: null
superseded_by:
  - ADR-0015
---

# Decision 0009: One built-package consumer and independent archive verification

Superseded by [ADR-0015](0015-workbench-and-verification-consumer.md).

## Status and scope

Approved on 2026-10-24. This records workspace topology and verification
ownership without requiring a particular task runner or permanent command names.

## Context

Source tests cannot prove published exports, declarations or archive contents.
A separate playground, generated consumer configurations and custom artifact
parsers duplicated setup and increased maintenance without matching how a real
application installs and uses the library.

## Decision

Keep a small pnpm workspace with one published library, one private interactive
consumer, and a private orchestration root. An optional private backend example
may live alongside these projects without becoming another published library
or replacing the controlled consumer. Each project declares its own
dependencies; share one pnpm lockfile. Introduce no monorepo/release framework
solely to coordinate these projects.

The consumer imports built public root/stylesheet exports, with no source
aliases or fallback. It owns interactive development and public integration
checks: bundler/NodeNext types, skeleton SSR as selected by
[ADR-0011](0011-internal-cache-and-browser-loading.md), fixture adapter behavior,
production build and browser interactions. Library tests may inspect private
modules. The original host, `davidcio-me`, supplied the initial live integration
context. Live backend checks may instead belong to the optional private reference
example, consuming built public exports. Keep its environment and opt-in live
writes separate from controlled consumer and archive checks. The current example
is described in the [architecture](../ARCHITECTURE.md#supabase-example).

Reuse the consumer's checked-in configuration/tests in two contexts: ordinary
workspace consumption and installation of the actual packed archive outside
the workspace. CI copies the consumer, substitutes its library dependency with
the archive, installs independently using npm and runs non-browser checks.
Test archive SSR on the documented minimum Node runtime as well as the
development runtime. Run browser checks in the workspace job without requiring
a duplicate browser run in the archive job.

Use standard TypeScript, ESLint, Vitest, Playwright, publint and attw checks for
their respective responsibilities. Keep public consumer type checks strict
with `skipLibCheck: false`, and keep browser CSS declarations outside NodeNext
and SSR fixtures. Retire custom emitted-JS/CSS parsers, archive allowlists,
lockfile graph comparisons and bespoke orchestration runners.

Pin consumer direct versions and use frozen workspace installs. Independent
npm installation resolves transitives normally; it is an additional real-world
installation context, not proof of identical dependency graphs.

## Alternatives and consequences

Source-only validation misses packaging errors. Workspace-only validation can
hide missing archive files and accidental local dependency resolution. Separate
playground/test consumers duplicate integration knowledge. Custom parsers can
overfit generated representation rather than supported behavior.

One consumer concentrates integration knowledge while preserving two kinds of
installation evidence. Developers must build before consuming changes, and a
cold independent install requires registry access. Standard validators do not
replace behavior tests; each gate must still exercise its stated contract.

## Evidence

- [Workspace decisions](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/workspace-consumer/plan.md#decisions)
- [Verification simplification](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/workspace-consumer/plan.md#verification-simplification-follow-up)
- [Verification commands](../../../DEVELOPMENT.md#package-verification)
- [Consumer guide](../../../apps/consumer/README.md)
- [CI jobs](../../../.github/workflows/check.yml)
