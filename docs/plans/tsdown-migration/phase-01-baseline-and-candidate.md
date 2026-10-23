---
title: Packaging Baseline and tsdown Candidate
type: phase-brief
initiative: tsdown-migration
phase: 1
status: completed
---

# Packaging baseline and tsdown candidate

Execution snapshot: 2026-10-22. Governed by the [migration plan](plan.md),
[package delivery contract](../../architecture/target-library.md#package-delivery),
[integration contract](../../architecture/integration-contract.md) and
[ADR-0001](../../decisions/0001-comment-model-v2.md).

The existing manifest, lockfile, architecture and documentation edits were
preserved. The normal build, source behavior and dependency classifications
remain unchanged. Package-extraction Phase 7 remains separate.

## Baseline

Environment: Node 24.21.0, pnpm 12.9.1, TypeScript 6.0.3.

- Initial `pnpm verify`: 66/67 tests passed; navigation with reduced motion
  disabled hit the existing 5-second test timeout. TypeScript/ESLint were skipped
  by the script after the failed test. An unchanged rerun passed 67/67 tests,
  then the command ended with signal 143 before full verification completed.
  No test timeout or implementation changes were made to obtain a pass.
- Final sequential baseline: `pnpm verify`, then `pnpm build`, then
  `pnpm verify:consumer` all exited 0. Verification passed 12 test files / 67
  tests, source/config TypeScript checks and ESLint. The build retained only the
  documented UMD warning; consumer CSS/declarations and strict bundler types
  passed.
- `pnpm build`: passed. The known UMD `react/jsx-runtime` missing-global warning
  remains. It is separate from the ESM contract and will disappear with Phase 2.
- `pnpm verify:consumer`: passed, including the existing CSS/declaration checks
  and bundler consumer with `skipLibCheck: false`.
- `pnpm pack --pack-destination /tmp/thread-spool-baseline`: passed; archive
  size 117,926 bytes. It contains 65 declarations, two JS formats, one CSS file,
  package.json, README and LICENSE: 71 files total, without repository source.
- Direct ESM import on Node 24.21.0: passed. Loading-state `renderToString`
  produced 3,048 bytes without `window` or `document`. This is a preliminary
  dist probe; packed, seeded SSR remains a Phase 2 harness requirement.

Runtime export baseline (preserve all eight): `ThreadSpool`,
`ThreadSpoolAdapterProvider`, `ThreadSpoolProvider`,
`createLegacyThreadSpoolAdapter`, `prefetchThreadSpoolQueries`,
`useThreadSpoolAdapter`, `useThreadSpoolConfig`, `useThreadSpoolSession`.

Artifact sizes are exact bytes; gzip uses Node's `gzipSync` defaults:

| Artifact | Vite baseline | Isolated tsdown candidate |
| --- | ---: | ---: |
| ESM | 174,411 (48,050 gzip) | 87,114 (20,173 gzip) |
| CSS | 19,989 (3,460 gzip) | 17,083 (3,251 gzip) |
| Declarations, total | 33,167 across 65 files | 10,517 (2,993 gzip), one file |
| UMD | 131,460 (42,032 gzip) | None |

These JS sizes are not a bundler-only comparison: the candidate externalizes
all runtime dependencies, while the baseline Vite build only externalizes React
and React DOM. Timing under concurrent local work is not a build benchmark.

Browser baseline: `pnpm dev:consumer`, `/consumer.html` in the in-app browser.
The page loaded dist CSS with the separate host shell stylesheet, rendered both
discussions, forms, replies, prose and the custom night avatar. Computed root
background/foreground were white / `rgb(15, 23, 42)` for default and
`rgb(11, 18, 32)` / `rgb(226, 232, 240)` for night, independently, at 654px root
width. This is a baseline observation, not Phase 4 browser acceptance.

The then-existing source-fallback rendering discrepancy (the default renderer
used HTML injection for the source fallback despite ADR-0001 requiring plain
text) was separate from this packaging probe: the probe did not change that
renderer or redefine the backend contract. The discrepancy was resolved on
2026-10-23 (see the
[workspace-consumer execution record](../workspace-consumer/execution.md)).

## Finalizer audit

Raw declarations were emitted separately with
`pnpm exec tsc -p tsconfig.build.json --outDir /tmp/thread-spool-raw-declarations`.
They contain 65 files / 32,716 bytes, 20 alias specifiers, 45 relative specifiers
(including five directory targets), and one side-effect CSS import.

| Job | Active example / finding | Replacement proof required |
| --- | --- | --- |
| Discover public graph after Vite cleans dist | 65 public-entry files; no playground/test declarations | Candidate emits one bundled declaration; clean packed graph check in Phase 2/3 |
| Remove CSS edge | `react/ThreadSpool.d.ts`: `./ui/styles.css` | Candidate contains no CSS import; packed NodeNext consumer must prove it needs no CSS shim |
| Resolve aliases | Fetch adapter declaration: `@/core/types` | Candidate resolves private types into the bundle; packed source-leak audit remains required |
| Add explicit ESM file paths | Root: `./react/ThreadSpool` becomes `./react/ThreadSpool.js` | Candidate removes private file edges; NodeNext compilation remains authoritative |
| Resolve directory targets | Root: `./adapters/fetch` becomes `./adapters/fetch/index.js` | Same bundled/private-edge elimination plus archive target validation |
| Cover different module-specifier syntax | Export declarations, import declarations and external `import("react")` / `import("@tanstack/react-query")` types are emitted; no local import-type or import-equals edge was found | Compile public type reachability, including SSR and host QueryClient; do not reduce coverage to import statements |
| Missing targets / NodeNext resolution | Finalizer checks each rewritten local target and throws on mismatch | attw plus real packed NodeNext consumer replaces this validation |
| Portable paths / minimal writes | Finalizer uses path separators and rewrites only changed files | Bundled candidate has no private relative edges; no rewrite pass is needed |

Candidate declarations reference only React and React Query as external modules;
no source aliases, repository absolute paths or CSS paths were found. This
inspection does not replace isolated consumer compilation.

Alternative evaluated: retaining Vite with plain tsc would require replacing at
least the 20 emitted alias edges and the extensionless/directory edges in source,
then separately addressing the CSS side-effect declaration. The compiler does
not bundle the 65-file public graph. A source import sweep alone cannot remove
all finalizer responsibilities. The candidate's single declaration and native
CSS extraction support retaining tsdown, subject to the unchanged harness.

## Candidate and CSS evidence

Historical Phase 1 commands (the probe config and Vite declaration configuration
were removed/promoted in Phase 3):

```bash
pnpm exec tsdown --config scripts/tsdown-candidate.config.ts
node scripts/check-css-artifacts.mjs node_modules/.tmp/tsdown-candidate
node scripts/check-css-artifacts.mjs dist thread-spool.js
```

The probe config, now promoted to the [normal config](../../../packages/thread-spool/tsdown.config.ts),
wrote only to ignored `node_modules/.tmp/tsdown-candidate`. It used the public entry, neutral
ESM, explicit dependency/subpath externalization, tsc declarations and the
official Lightning CSS path with minification. There are no artifact repairs.
The config needs explicit repository `cwd` because it lives under scripts, and
`tsconfig.app.json` because the root references-only config cannot emit this
entry without project-build mode.

Pinned tools were reconfirmed from installed published metadata and the lockfile:
tsdown / CSS 0.23.1, Lightning CSS 1.33.0, publint 0.3.25, attw CLI/core 0.18.5,
Rolldown 1.2.15, declaration plugin 0.28.8. No pins changed. The
[official CSS documentation](https://tsdown.dev/options/css) still describes
experimental support; installed declarations confirm the selected options and
target precedence. [Declaration documentation](https://tsdown.dev/options/dts)
confirms bundled declaration generation. The direct Node engine constraints
remain as recorded in the parent plan and are satisfied by Node 24.21.0.

Fixed candidate browser syntax floors: Chrome/Edge 124, Firefox 125, Safari 17.4.
These are deliberate fixed probe targets, not a moving Baseline query or a claim
that every historical browser has been tested. CSS targets are specified only
in `css.lightningcss.targets`; JS has separate matching browser targets and a
provisional Node 22 target. No polyfills are added.

The CSS validator (`scripts/check-css-artifacts.mjs`, since retired) parses actual
minified output with Lightning CSS. Both builds passed:

- First effective layer appearances: theme, base, components, in that order.
  Repeated layer declarations and the three layer-qualified source imports
  merge into those three blocks; no unresolved import remains.
- All five hooks, six theme inputs and 80 classes remain; private classes have
  corresponding JS mappings, without assuming Vite's generated name format.
- Root ancestors remain `:where(.thread-spool-root)`, preserving zero ancestor
  specificity; nested rules inherit that root. No module escape remains.
- Candidate keyframes are `OEH9vW_loadingEntry` and `OEH9vW_pulse`; animation
  references match, and reduced-motion rules ship. Vite's scoped names differ.
- Candidate has 137 parsed style rules versus Vite's 128; transformed/nested
  rule counts are not an API contract.

Negative controls correctly rejected swapped layers, an uncompiled module
escape, an unmapped private class and a broken animation reference. The candidate
config also passed a standalone strict NodeNext TypeScript check using
`--lib ES2023,ESNext.Disposable --types node`; no `skipLibCheck` was used.

The candidate directly imports on Node 24.21.0 and matches the eight exports.
Its loading SSR probe fails with `Cannot read properties of undefined (reading
'DEV')` in the existing QueryProvider. Both QueryProvider and useSubmitComment
use Vite's `import.meta.env.DEV`; Phase 2 must remove library dependence on it,
as already required by the plan, rather than adding a Vite environment shim.

## Node SSR minimum — 2026-10-23

The remaining runtime gate passed on Node 22.0.0 using the externalized Vite ESM
output and then the installed pnpm archive. The same loading/seeded SSR fixture
passed on development Node 24.21.0. The Node 22 binary was installed into
`/tmp/thread-spool-node22` from pinned `node-linux-x64@22.0.0` without lifecycle
scripts. Repeating the packed check then used
`THREAD_SPOOL_SSR_NODE=/tmp/thread-spool-node22/node_modules/node-linux-x64/bin/node pnpm verify:consumer`
(since retired); today's equivalent is `pnpm check:package` followed by
`node apps/consumer/tests/package-ssr.mjs` under a Node 22 binary, as
[DEVELOPMENT.md](../../../DEVELOPMENT.md#package-verification) describes.

The isolated installation resolved React/React DOM 19.3.0, React Query 5.102.8,
Floating UI React 0.27.20 and react-error-boundary 6.1.6. React declares Node
`>=0.10.0`; the other direct runtime packages declare no stronger Node engine
floor. Actual external import and render evidence establishes Node 22.0.0 as
the chosen SSR floor, separately from the development toolchain requirement.
This does not claim compatibility with every historical peer version.

Phase 1 is complete. Phase 2's independent packed harness must pass before
switching the normal bundler. The CSS validator was renamed to
`check-css-artifacts.mjs` when it became part of that reusable harness.
