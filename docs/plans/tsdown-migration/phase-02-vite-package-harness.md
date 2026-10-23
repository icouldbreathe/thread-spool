---
title: Vite ESM Delivery and Packed Consumer Harness
type: phase-brief
initiative: tsdown-migration
phase: 2
status: completed
depends_on:
  - phase-01-baseline-and-candidate
---

# Vite ESM delivery and packed consumer harness

Completed 2026-10-23 under the [migration plan](plan.md) and
[package delivery contract](../../architecture/target-library.md#package-delivery).

## Delivery changes

Vite remained the library bundler throughout this phase. It emitted only
`dist/index.js`, 65 finalized declaration files and `dist/style.css`. The manifest
now exposes `types` and `import` at the root, exports the stylesheet separately,
omits `main`/`module`/`require`, and marks CSS as side-effectful. Runtime package
imports and their subpaths are externalized. The UMD warning is gone because the
UMD build is gone.

React Query moved to a peer with tested lower bound 5.102.8 (`^5.102.8`), retaining
the development installation. Devtools moved to devDependencies and the
playground uses its existing QueryClient through the documented `client` prop.
The library no longer imports Devtools or accesses `import.meta.env.DEV`.
The success-only development console message was removed; mutation callbacks,
invalidation, error handling and provider behavior remain intact.

The declaration finalizer remains temporarily for Vite. Its removal belongs to
Phase 3 after the candidate passes the same harness.

## Independent harness

[`scripts/verify-package.mjs`](../../../scripts/verify-package.mjs) is invoked by
`pnpm verify:consumer`. It:

1. Creates an actual pnpm archive and checks its contents. Runs the pinned
   publint CLI with strict warnings and attw CLI against that archive, using
   `--profile esm-only --entrypoints .` without suppressing supported ESM rules.
2. Installs the archive into a fresh `/tmp/thread-spool-consumer-*` application
   with explicit React, React DOM, React Query and React types. No symlink,
   alias, repository source or fallback supplies the package.
3. Checks manifest/export targets, ESM format, declared runtime imports and
   source-path leakage. Uses the focused CSS parser checks for layers, root
   scoping, hooks, variables, classes, keyframes and references.
4. Runs [`consumer/package-ssr.mjs`](../../../consumer/package-ssr.mjs) through
   public exports on development Node and optionally `THREAD_SPOOL_SSR_NODE`.
   It checks all eight runtime exports, stylesheet resolution, loading and
   prefetched root/reply content, no render-time fetching and both provider modes.
5. Runs project TypeScript 6.0.3 with NodeNext and bundler resolution and
   `skipLibCheck: false`. [`node-next.mts`](../../../consumer/node-next.mts) and
   [`contract.tsx`](../../../consumer/contract.tsx) exercise models, adapter,
   provider, SSR, host QueryClient and customization types. NodeNext includes no
   CSS declarations. The browser fixture has its own `*.css` declaration, as a
   replacement for the repository fixture's Vite client types.
6. Builds the existing browser fixture in production from that installation.
   A module audit checks that dependencies come from the isolated consumer,
   with no nested React/React DOM/React Query copies, source fallback or Devtools.
   Parses retained production CSS and verifies package classes/animations and
   theme inputs survive; checks JS mappings without a Vite-specific name format.

The old `scripts/check-artifacts.mjs` was removed: standard validators and real
consumer compilation replace its generic/type-string checks. Its CSS contract
coverage now lives in [`check-css-artifacts.mjs`](../../../scripts/check-css-artifacts.mjs).
The harness validates output and never repairs declarations or CSS.

## Verification and observations

- `pnpm verify`: passed, 67/67 tests, TypeScript and ESLint.
- `pnpm build`: passed; one ESM artifact, no UMD warning.
- `THREAD_SPOOL_KEEP_CONSUMER=1 THREAD_SPOOL_SSR_NODE=/tmp/thread-spool-node22/node_modules/node-linux-x64/bin/node pnpm verify:consumer`:
  passed all validators, NodeNext/bundler types, runtime checks and production
  CSS/peer checks. The successful Vite archive contained 70 files / 44,632 bytes
  before subsequent README changes. Publint offered only the existing missing
  license metadata suggestion; no warning/error was suppressed.
- Node 22.0.0 and 24.21.0 passed loading/seeded SSR with React/React DOM 19.3.0,
  React Query 5.102.8, Floating UI React 0.27.20 and react-error-boundary 6.1.6.
- Production browser output: 350.97 kB JS, 21.20 kB CSS including host shell CSS.
  Served the retained production directory on localhost:4174. Both discussions,
  four custom avatars, forms, replies and prose rendered; no warning/error log
  appeared. Default/night computed colors matched the Phase 1 baseline, through
  one production stylesheet, with independent root themes.

Harness development caught two fixture assumptions: the library does not import
React DOM directly (Floating UI owns portals), so externalization must not
require an unused direct import; the copied browser fixture needs CSS import
types. The corrected checks retain React DOM externalization and production
deduplication, and keep NodeNext free of CSS declarations.

Phase 3 may now measure the isolated tsdown candidate against this harness.
Only its package-directory argument may change; the assertions must stay intact.
