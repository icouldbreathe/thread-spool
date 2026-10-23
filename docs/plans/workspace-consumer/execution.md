---
title: Workspace Consumer Execution Record
type: phase-brief
initiative: workspace-consumer
phase: 4
status: completed
---

# Execution record

## Baseline and inventory

The working tree initially contained only the untracked [plan](plan.md), retained
and updated during execution. Existing packaging changes were already committed.
Before relocation, `pnpm verify`, `pnpm build`, and `pnpm verify:consumer` passed
in sequence on Node 24.21.0 / pnpm 12.9.1. The original archive contained six files
(three distribution artifacts, manifest, README and LICENSE); publint reported
only the existing missing-license-field suggestion, and attw's ESM profile passed.
The baseline also passed packed loading/seeded SSR, strict NodeNext/bundler types,
shared-peer checks and production CSS retention/mappings.

Library aliases (`@/`) remain private to library build/tests and now resolve
inside `packages/thread-spool/`. Source, tests, tsdown, Vitest and TypeScript
configs moved together. ESLint stays shared at the root. The library has its
own README and existing GPL license material. No new public API or package split
was introduced. Root and consumer manifests are private.

The consumer imports built public exports only. Its HTML, Vite config, browser
source/styles, type fixtures and SSR test moved to `apps/consumer/`. Existing
consumer controls already covered viewer/guest switching, auth requirement,
reset, delays, one-shot read/mutation errors, two themes, narrow widths, prose,
replies, edit/delete and pagination. The old live-backend proxy, sample article
and redundant Bob viewer preset are deliberately retired. Devtools moved to the
consumer's default host-created QueryClient and load only in development. One
maintained consumer mock replaces the playground mock; its regression tests cover
paging, batching, create/update/delete, escaping, viewer policy, failures and reset.

The only existing CI workflow checks documentation links; it now includes package
and consumer READMEs. No existing build job or working directory required moving.
Completed initiative/research paths remain historical, as allowed by the plan.

## Assertion ownership

| Prior assertion | Current owner |
| --- | --- |
| Packed allowlist, ESM-only artifacts | Archive runner |
| Package metadata/type compatibility | publint and attw |
| Exports, side effects, peer policy, declared/external runtime imports, chunk targets, source/Vite/Devtools leaks | Repository artifact checker |
| Scoped rules/layers/theme inputs/animations and JS/CSS agreement | Consumer's focused CSS checker, reused for artifacts and production |
| Public API types, host QueryClient, customization | Consumer checked-in bundler and NodeNext fixtures/configs |
| CSS-free exports and loading/seeded SSR/provider modes | Consumer SSR script |
| Production stylesheet retention/shared peers/no source fallback or Devtools | Consumer Vite audit |
| Replies/collapse, failures, themes, narrow layout, loading/empty/auth, reduced motion | Consumer Playwright tests |
| Independent archive resolution and repeatable tool versions | Archive runner and copied lock graph, drift assertions, frozen install |

The runner copies checked-in implementations and invokes consumer scripts; it no
longer generates TypeScript or Vite configurations. Failed temporary projects
remain available for inspection. The optional Node minimum SSR binary remains
supported. Root commands document dependency order and avoid repeating gates.

## Verification

Clean workspace acceptance used Node 24.21.0 and pnpm 12.9.1. All generated
`node_modules` directories (root, library and consumer) were removed before
`pnpm install --frozen-lockfile`; installation passed with no resolution changes.

`pnpm verify:workspace` runs the gates once in dependency order:

| Gate | Result |
| --- | --- |
| `pnpm verify` | Passed: 11 library test files / 60 tests, TypeScript and ESLint |
| `pnpm build` | Passed: ESM, declarations and one stylesheet, unchanged runtime targets |
| `pnpm check:consumer` | Passed: strict bundler, NodeNext and tooling/browser-test types; loading/seeded SSR; 3 adapter tests; audited production build |
| `pnpm test:browser` | Passed: 2 production browser scenarios |

Library source is byte-identical to the pre-move source tree. Public bundled
`index.d.ts` is byte-identical to the baseline build. The only retired library
unit-test file covered the removed playground mock; its maintained replacement
has consumer-owned regression coverage.

`pnpm dev` passed a separate browser watch check: temporarily changing library
TypeScript changed both visible headings, changing library CSS changed the
computed default theme, and restoring both files refreshed the browser again.
No server/browser restart, source alias or source fallback was used. Watch uses
`--no-clean` to keep exports available during rebuilds. The final check recorded
no browser exceptions or HTTP failures. SIGINT stopped both detached child
process groups; the dev port closed and no watcher/server processes remained.
The gallery screenshot was visually reviewed for independent themes and prose.

Disposable negative package probes confirmed publint and attw reject a missing
public declaration export and the CSS checker rejects a removed public accent
input. These probes never changed workspace artifacts. Existing validator
coverage therefore still fails on contract regressions.

All 23 topical documents pass `docs/schema.json`. Lychee's offline link/fragment
check and `git diff --check` pass. Searches found no active references to the old
consumer HTML/config or playground paths. The consumer's own adapter test
imports its local source, while all library imports use public exports.
Historical initiative/research descriptions intentionally retain old paths;
relocated-file links in the completed tsdown phase records were repaired.
The future example remains Phase 7 of the extraction roadmap.

The final isolated gate passed with:

```bash
THREAD_SPOOL_SSR_NODE=/tmp/thread-spool-node22/node_modules/node-linux-x64/bin/node THREAD_SPOOL_KEEP_CONSUMER=1 pnpm verify:consumer
```

The pnpm archive contained exactly six files: `dist/index.js`,
`dist/index.d.ts`, `dist/style.css`, `package.json`, `README.md` and `LICENSE`.
Public exports, dependency classifications and runtime targets match baseline;
no root tooling, consumer code, source or tests ship. Publint and attw's ESM-only
profile passed. Publint retains its pre-existing suggestion to add a license
metadata field; the existing license file is packed.

The independent consumer passed artifact/import/CSS checks, all three strict
TypeScript configurations, loading/seeded SSR on Node 24.21.0 and Node 22.0.0,
three mock-adapter tests, audited production build and both Playwright scenarios.
Dependency versions and graph edges match the workspace lock graph; pnpm may
reclassify a shared root dependency as optional in isolation without changing
its version or graph. The successful temporary project was retained at
`/tmp/thread-spool-consumer-BMWvEF/app` for inspection; its production screenshot
was reviewed along with the development gallery.

All four plan phases are complete. Phase 7 host integration/release hardening
and the separately documented plain-text rendering gap remain outside this
repository-organization initiative.


## Verification simplification follow-up — 2026-10-23

The user subsequently approved removing all custom `scripts/` machinery.
The consolidation evidence above remains historical. Root commands are now
`dev`, `build`, `test`, `check` and `check:package`; pnpm provides parallel dev
processes, and publint/attw validate the pnpm archive. Emitted-code parsing,
CSS mapping audits, file allowlists and lockfile graph comparisons are removed.
Existing SSR, adapter and browser behaviour tests remain. A standard CI job
copies the consumer outside the repository, installs the archive with npm and
runs its non-browser checks plus minimum-runtime SSR. Direct consumer versions
are pinned; npm resolves transitive dependencies normally. See
[current development guidance](../../../DEVELOPMENT.md#package-verification).

Validation was completed after the interrupted run on 2026-10-23. Checks ran
sequentially with `NODE_OPTIONS=--max-old-space-size=768`; Vitest used
`--maxWorkers=1` to limit memory use. No implementation changes were made.

- `pnpm install --frozen-lockfile`: passed without lockfile changes.
- Library Vitest: 11 files / 60 tests passed; library TypeScript and ESLint passed.
- `pnpm check:package`: passed, including build, pnpm pack, publint and attw's
  ESM-only profile. The archive contains the intended six files. The existing
  license-metadata suggestion remains non-blocking.
- Consumer `check`: strict bundler/NodeNext/tooling types, SSR, three adapter
  tests and production build passed.
- Browser verification then had one unresolved finding (resolved below). The ordinary command
  repeatedly times out at `apps/consumer/tests/browser/consumer.spec.ts:29`:
  Playwright fills the reply textarea, but the form is subsequently empty and
  its Reply submit button remains disabled. The trace reaches that click at
  about three seconds and waits there until the 30-second deadline. The other
  scenario passes. A diagnostic rerun with a 90-second limit passed both in
  10.5 seconds, indicating timing-sensitive behaviour rather than proving the
  ordinary gate green. `pnpm check` must not yet be reported as passing.
- The CI archive-install steps were exercised locally in a fresh temporary
  directory: npm installed the archive, the copied consumer passed its checks,
  and SSR passed on Node 24.21.0 and Node 22.0.0. Hosted CI was not dispatched.
- The simplified pnpm parallel development command refreshed temporary library
  TypeScript and CSS edits without a restart or browser/HTTP errors. Source was
  restored; SIGINT stopped both child processes and closed the development port.
- Documentation frontmatter, offline Markdown links/fragments and
  `git diff --check` passed. Library source remains byte-identical to baseline.

No custom scripts or artifact parsers were restored. The reply browser scenario
was the remaining verification finding at that point; the subsequent fix is
recorded below.


## Rendering and browser regression fixes — 2026-10-23

The user requested fixes for the reply scenario and source-only content
rendering. The reply failure was test automation filling by placeholder while
the animated form was still `aria-hidden` and `inert`, matching the upstream
[Playwright inert-input issue](https://github.com/microsoft/playwright/issues/42967).
The test now selects the accessible reply form/textbox, verifies the entered
value and checks that submission is enabled. Its ordinary timeout is unchanged;
no UI state workaround or arbitrary wait was added.

`DefaultCommentContent` now uses HTML rendering only when the backend supplies
`body.rendered`. Without it, React renders `body.source.value` as text. Backend
HTML sanitization remains authoritative. Regression tests cover literal markup
for plain-text and Markdown source, rendered HTML, explicitly empty rendered
content, and escaping during source and built-package SSR. The normative
architecture no longer lists this as an implementation gap.

Repeated browser runs also exposed interference between mutation-triggered
reads and the fixture's one-shot read-failure flag. Read recovery now has a
fresh-page scenario that waits for initial replies before injecting failure,
then verifies replies return after retry.

Verification passed with a bounded Node heap and one test worker:

- The source-only DOM regressions failed before the fix (two failures) and pass
  after it. The complete library suite passes: 12 files / 65 tests.
- Library TypeScript and ESLint, `pnpm check:package` (build, pack, publint and
  attw), and the consumer's strict types, SSR, three adapter tests and production
  build passed. Browser-test tooling types were checked after scenario isolation.
- Playwright's three production scenarios each passed three repetitions:
  nine passes at the unchanged normal timeout, without retries.
- A fresh npm archive installation passed the updated source-escaping SSR
  assertions on Node 24.21.0 and Node 22.0.0.
- Documentation schema, offline links/fragments and `git diff --check` passed.

The reply verification finding and plain-text rendering gap are resolved.
