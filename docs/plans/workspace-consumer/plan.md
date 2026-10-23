---
title: Workspace and Consumer Consolidation
type: plan
initiative: workspace-consumer
status: completed
active_phase: null
total_phases: 4
---

# Workspace and consumer consolidation

## Goal and scope

Organize the repository as a small pnpm workspace with one published library
and one private consumer application. Make the consumer the sole interactive
development application, retire the playground, and let the consumer own its
configuration and integration tests. Reduce custom package-verification code
without losing evidence that the published archive works outside this repository.

All four phases are complete. The user authorized execution on 2026-10-23;
see the [execution record](execution.md) for inventory and verification evidence.

| Phase | Status |
| --- | --- |
| 1: Workspace boundaries | Complete |
| 2: Sole consumer development app | Complete |
| 3: Consumer checks and archive runner | Complete |
| 4: Release verification and documentation | Complete |

The [target architecture](../../architecture/target-library.md), including its
[package delivery contract](../../architecture/target-library.md#package-delivery),
remains authoritative. Preserve the [integration contract](../../architecture/integration-contract.md)
and [ADR-0001](../../decisions/0001-comment-model-v2.md). This is a repository
organization change, not a split into separately published core, client, or UI
packages. The completed [tsdown migration](../tsdown-migration/plan.md) provides
the verification baseline. [Package extraction Phase 7](../package-extraction/plan.md)
still owns the future Astro/Supabase example and release hardening.

## Verification simplification follow-up

On 2026-10-23 the user authorized retiring the custom verification/orchestration
machinery after consolidation. The phase record below describes that completed
migration; its custom-runner details are historical. Current commands live in
[DEVELOPMENT.md](../../../DEVELOPMENT.md#package-verification). The workspace
layout, public package contracts and behaviour tests remain in place, while
standard validators and a small CI archive-install job replace `scripts/`.

## Target layout

```text
package.json                       Private root; repository commands/tooling
pnpm-workspace.yaml
pnpm-lock.yaml                     One workspace lockfile
packages/
  thread-spool/
    package.json                   @icouldbreathe/thread-spool; published
    README.md
    LICENSE                        If present/required by repository licensing
    src/                           Existing core/client/UI/adapter boundaries
    test/                          Library unit, component and source SSR tests
    tsconfig*.json
    tsdown.config.ts
    vitest.config.*                 Existing test configuration, relocated
apps/
  consumer/
    package.json                   Private; workspace:* library dependency
    index.html
    src/                           Browser app, mock adapter and shell styles
    tests/                         Public API/types, packed SSR, browser checks
    tsconfig.json                  Editor/browser entry configuration
    tsconfig.bundler.json
    tsconfig.node-next.json
    vite.config.ts
    README.md
docs/
examples/                          Future host integration; not created here
```

Exact internal consumer filenames can follow the existing fixtures. The
boundaries matter more than renaming files. Shared root tooling is permitted;
each project declares the dependencies and scripts it actually uses. Do not
depend on accidental root hoisting. Keep consumer configuration self-contained
so it works when copied outside the workspace.

## Decisions

- Publish only `@icouldbreathe/thread-spool`, with its existing name, exports,
  peer policy, ESM output, declarations, stylesheet and runtime targets. Mark
  the root and consumer manifests `private: true`.
- Consumer imports use the library's public root and stylesheet exports, which
  resolve to built output. No source aliases, relative source imports, or source
  fallback. Library unit tests may continue testing private library modules.
- Retain tsdown for the library, Vite for the consumer, and the existing library
  test runner. Add no monorepo task framework or release-management framework
  solely for this move. Preserve verified tool versions unless a concrete
  migration requirement justifies a change.
- The consumer replaces the playground. Preserve useful interactive coverage
  through its existing controls; do not copy an entire second app or adapter.
  The legacy live-backend proxy is not a required consumer feature: real host
  integration belongs to the planned example. Record any deliberately retired
  playground capability during the inventory.
- If Devtools remain useful, keep them consumer-owned, use the host QueryClient,
  and load/render them only in development. They must remain absent from the
  published library and production consumer bundle.
- Use checked-in bundler and NodeNext TypeScript configurations for both local
  checks and archive verification. Keep `skipLibCheck: false` for these consumer
  checks. Browser stylesheet declarations stay out of NodeNext/SSR checks.
- Retain two verification contexts: routine workspace consumption and isolated
  archive consumption. Workspace success alone cannot verify archive contents.

## Phase 1: Inventory and establish workspace boundaries

1. Preserve existing working-tree changes, especially the completed packaging
   migration. Record the baseline using the current commands in
   [DEVELOPMENT.md](../../../DEVELOPMENT.md), sequentially: `pnpm verify`,
   `pnpm build`, then `pnpm verify:consumer`.
2. Inventory source/test aliases, build and test configuration, scripts,
   manifests, HTML entries, documentation paths and CI working directories.
   Compare playground capabilities with the consumer and map every current
   package-verification assertion to its future owner.
3. Move the library and its package-local configuration/tests into
   `packages/thread-spool/`. Move the consumer into `apps/consumer/`, give it a
   private manifest, and declare its library dependency as `workspace:*`.
4. Add workspace configuration, make the root private, and relocate dependencies
   to their actual owners. Keep one lockfile and the existing version policy.
   Ensure the library package contains its publishable README and applicable
   license material rather than assuming repository-root files are packed.
5. Wire root commands to project scripts with explicit dependency order: library
   build before consumer checks/build. Update the architecture's repository-path
   description and distinguish package-relative `src/` paths from root paths.
   Update contributor instructions where repository paths change.

Exit: a frozen-lockfile installation works; library tests/build and consumer
build run through workspace scripts; consumers resolve public built exports;
the library manifest still describes exactly one published package.

## Phase 2: Make the consumer the sole development app

1. Keep the existing consumer gallery, mocks, viewer/reset controls, delay and
   failure controls, independent themes and width choices. Port only missing
   useful scenarios from the Phase 1 inventory through public library APIs.
2. Make root `pnpm dev` start the consumer and the required library build/watch
   process. Confirm changes to library TypeScript and CSS rebuild and appear in
   the browser without restarting the development server. Use supported watch
   configuration; do not solve development convenience with source aliases.
   Stop child processes cleanly when the root command exits.
3. Keep consumer shell styles separate from library styles. Test default package
   styling without host reset styles or selectors reaching into private internals.
4. Relocate or remove Devtools as decided above. Delete the playground, old HTML
   entry and obsolete source-development Vite/proxy configuration only after
   the consumer covers the agreed development scenarios.
5. Update development instructions and current architecture references to the
   playground. Preserve completed initiative records as historical evidence.

Exit: one documented dev command opens one application; library JS and CSS
changes refresh correctly; no active workflow depends on the removed playground;
production output contains no Devtools.

## Phase 3: Consumer-owned checks and a small archive runner

1. Check in the bundler and NodeNext configs, using a local shared base where
   helpful. Point editor configuration at the same settings. Preserve public
   type coverage, host-created QueryClient coverage, and CSS-free NodeNext checks.
2. Give the consumer scripts for type checks, loading/seeded SSR, production
   build and browser checks. Browser tests should cover meaningful interaction
   and styling behavior, including replies/collapse, failure recovery, independent
   themes and reduced motion. Reuse existing scenarios and tools where possible.
3. Keep publint and attw's ESM-only profile against a pnpm-created archive. Retain
   Thread Spool-specific assertions for exports, external/shared peers, CSS
   retention and JS/CSS agreement, and SSR without DOM globals or CSS loaders.
   Prefer ordinary consumer tests and maintained validators over generic custom
   parsing; assertions may be retired when their maintenance cost exceeds their value.
4. Reduce `scripts/verify-package.mjs` to necessary artifact validation and
   orchestration. Copy the consumer's checked-in app, configs and tests to a
   temporary directory outside repository resolution, excluding generated files
   and `node_modules`. Replace only its local library dependency with the packed
   archive; do not generate parallel TypeScript, Vite or test implementations.
5. Install explicit consumer dependencies and tools in that isolated project,
   then invoke its own scripts. Choose and document a repeatable dependency
   installation policy consistent with the workspace's locked tool versions;
   do not silently resolve a fresh set of latest versions. Verify the installed
   library is a real archive installation with no repository/source fallback.
6. Preserve optional testing on the documented Node SSR minimum and the ability
   to retain failed/inspectable temporary output. Diagnostics must identify the
   archive, failing command and temporary project location.

Exit: the same checked-in consumer configs/tests pass locally and against the
isolated archive; generic validator failures and real contract regressions still
fail the gate; no generated duplicate configs remain. Document the remaining
custom checks and why they are needed.

## Phase 4: Release verification and documentation

1. From a clean installation, run root verification, library build, consumer
   checks/production build and archive verification in dependency order. Confirm
   root scripts do not recursively invoke themselves or duplicate expensive
   gates unintentionally. Record exact commands and outcomes.
2. Review the packed file list: only intended library artifacts and package
   metadata/documentation ship. Root tooling, consumer files and tests must not
   ship. Confirm public exports/types and dependency classifications match the
   baseline, and run the documented minimum-runtime SSR check.
3. Verify the production consumer in a browser, including reduced motion,
   stylesheet retention, independent themes, loading/error states and collapse.
   Confirm the development watch workflow separately from production behavior.
4. Update root/package/consumer READMEs, DEVELOPMENT.md, contributor instructions,
   CI and the documentation index. Explain the workspace and archive paths,
   dependency ownership, rebuild behavior and publishing the library directory.
   Keep the example/release-hardening roadmap coherent with the new paths.
5. Search for stale active references to removed paths/config generators and
   the playground; explain intentional historical references. Validate plan
   frontmatter and relative links, and mark phases complete only with evidence.

Exit: the repository has one published library and one private development/test
consumer, documented commands work, the archive passes independent checks, and
the old playground and duplicate configuration machinery are removed.

## References and rationale

- [pnpm workspaces](https://pnpm.io/workspaces): supported local project linking
  through `workspace:` and handling of dependencies during pack/publish.
- [npm package metadata](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/):
  `private: true` prevents publication; `files` controls archive contents.
- [Radix workspace configuration](https://github.com/radix-ui/primitives/blob/main/pnpm-workspace.yaml):
  an established library repository with separate application/package workspaces.
- [Floating UI contributing guidance](https://github.com/floating-ui/floating-ui#contributing):
  pnpm workspace development and browser/visual test applications.
- [publint](https://publint.dev/docs/): maintained package compatibility checks.

These sources support the approach; they do not prescribe these exact directory
names or require a workspace for every library.
