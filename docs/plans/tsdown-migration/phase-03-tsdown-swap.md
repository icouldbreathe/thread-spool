---
title: tsdown Build Swap
type: phase-brief
initiative: tsdown-migration
phase: 3
status: completed
depends_on:
  - phase-02-vite-package-harness
---

# tsdown build swap

Execution: 2026-10-23, governed by the [migration plan](plan.md) and
[package delivery contract](../../architecture/target-library.md#package-delivery).

## Prerequisite evidence

The isolated candidate passed the unchanged Phase 2 harness before the normal
build changed. The only plumbing change was staging its three artifacts under
`dist/` beside the existing manifest, README and LICENSE, then supplying that
directory to `scripts/verify-package.mjs`. Publint, attw ESM, NodeNext and bundler
compilation, loading/seeded SSR on Node 22.0.0 and 24.21.0, and production CSS and
peer audits all passed. The candidate archive contained six files / 40,371 bytes.
Production output included host shell CSS: 350.76 kB JS and 20.93 kB CSS.

Exact versions remain tsdown / CSS 0.23.1, Lightning CSS 1.33.0, Rolldown 1.2.15,
declaration plugin 0.28.8, TypeScript 6.0.3, publint 0.3.25 and attw 0.18.5.
No tool pins changed during the swap.

## Implementation

- [`tsdown.config.ts`](../../../packages/thread-spool/tsdown.config.ts) uses the root entry, neutral
  ESM, explicit external dependency/subpath matching, `fixedExtension: false`,
  explicit manifest exports, tsc declaration bundling and one minified static
  stylesheet. Fixed CSS targets live only in `css.lightningcss.targets`;
  browser/Node JS syntax targets are separate.
- `pnpm build` is now `tsc -b && tsdown`. `pnpm verify` retained source tests,
  TypeScript and ESLint, while `verify:consumer` remained independent; both
  were superseded on 2026-10-23 by `pnpm check` / `pnpm check:package` (see the
  [workspace-consumer execution record](../workspace-consumer/execution.md)).
- Vite retained source aliases/proxy and playground development at swap time;
  its library build configuration was removed. Vitest and consumer development
  remained; the 2026-10-23 consolidation removed the playground and source
  aliases (same execution record).
- The build-config TypeScript project includes tsdown and checks declarations
  strictly with Node types and `ESNext.Disposable` support.
- `scripts/finalize-declarations.mjs` and `tsconfig.build.json` are deleted.
  There is no post-build declaration or CSS rewriting/replacement script.

The side-effect audit found the library's stylesheet import and ordinary
context/default/function initialization. No host-global registration or JS
side-effect-only entry requires an extra manifest exception. CSS remains
explicitly side-effectful through `sideEffects: ["**/*.css"]`.

## Finalizer closure

Every [Phase 1 audit row](phase-01-baseline-and-candidate.md#finalizer-audit) is
accounted for: tsdown owns clean declaration emission and bundles the private
graph into one file, eliminating CSS imports, alias edges and extensionless or
directory targets. The packed graph is checked by publint, attw and real strict
NodeNext/bundler compilation. Host React Query types and customization/SSR types
remain reachable. Source-path checks found no private alias or absolute
repository leakage. The build needs no second mutation pass or separator
normalization script. Missing target checks now fail through archive inspection,
validators and consumer compilation rather than a repair script.

## Verification

- `pnpm verify && pnpm build`: passed sequentially, 67/67 tests, source/config
  types and ESLint. A clean tsdown build removed the previous Vite graph and
  emitted exactly three files.
- Playground: served through Vite; temporarily changing the header text updated
  the browser via hot reload, then the original text was restored and observed.
  Devtools opened and showed the existing comments, replies and viewer-policy
  query keys from the playground QueryClient.

| Artifact | Final exact bytes | gzip bytes |
| --- | ---: | ---: |
| `index.js` | 86,864 | 20,081 |
| `index.d.ts` | 10,517 | 2,993 |
| `style.css` | 17,083 | 3,251 |

Compared with Phase 1, the declaration graph shrank from 65 files / 33,167 bytes
to one file / 10,517 bytes, and CSS from 19,989 to 17,083 bytes. The intermediate
Vite ESM was 64.49 kB with JS minification; tsdown's JS is not minified, so those
JS sizes do not measure bundler efficiency. No build-speed claim is made.

The final normal-output `pnpm verify:consumer` run passed with
`THREAD_SPOOL_KEEP_CONSUMER=1` and the Node 22.0.0 binary supplied. It checked
the six-file / 40,340-byte pnpm archive, both runtime versions, strict type
consumers, validators and production CSS/peer audits. Production JS/CSS matched
the pre-swap candidate sizes and content hashes. No harness assertion changed
for the swap. Candidate output/staging directories were removed after this
pass. Phase 3 is complete; Phase 4 browser acceptance remains.
