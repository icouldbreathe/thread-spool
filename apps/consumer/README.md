# Built-package consumer

This private app is the sole interactive development application. It imports
`@icouldbreathe/thread-spool` and its public stylesheet from built output, with
no private library imports or source aliases.

From the repository root, use `pnpm dev`. The library builds first, then pnpm
runs tsdown watch and Vite in parallel. Vite tracks the linked package's built
modules, so TypeScript and CSS changes refresh the browser. Ctrl-C stops both.
The application is served at `/`.

The gallery covers independent default/night themes, viewer/guest controls,
request delays and one-shot failures, reset, empty discussions, nested replies, tombstones,
pagination, semantic prose, widths and public Avatar/class overrides. Arm a Root read
failure using the fixture command strip, then navigate to an uncached page to exercise
recovery. Each discussion has its own provider and library-owned cache. During
development, each provider renders TanStack Query Devtools using its internal
client through context. The default instance opens from the bottom-left corner;
the night instance opens from the bottom-right. React Query and Devtools
are pinned development dependencies in this consumer. Vite deduplicates and
prebundles React Query so the linked package and Devtools share its context.
Devtools load only during development and are excluded from production output.
Self-contained section mode remains covered by the library integration and
hydration tests and the consumer’s public SSR checks.
Live backend configuration belongs to the private Supabase example.

## Checks

Root `pnpm check` verifies formatting, builds the library, then runs root `pnpm lint:consumer` and this project's checks:

- `lint:consumer` (from the workspace root): ESLint for consumer `.ts`/`.tsx` source, tooling and type/browser fixtures. It uses the root configuration and is separate from the independently copied archive consumer.
- `typecheck`: strict bundler, NodeNext and tooling/browser-test configurations.
  The editor extends the bundler config. Browser stylesheet declarations stay
  out of the NodeNext checks; `skipLibCheck` is false.
- `test:ssr`: skeleton rendering in both provider modes, public exports and
  stylesheet resolution, and no browser globals/CSS loaders or adapter calls.
  Library source tests separately verify skeleton hydration and browser loading.
- `test:adapter`: bounded roots/previews, continuation replies, mutations, escaping, failures and reset.
- `build`: the ordinary Vite production build, written to `production/`.
- `test:browser`: Playwright serves that production build and checks replies,
  collapse, read/mutation recovery, themes, narrow layout, viewer controls,
  loading/empty states and reduced motion.

To run only this app's non-browser checks after a library build:

```bash
pnpm --filter @thread-spool/consumer check
```

Install the browser once with
`pnpm --filter @thread-spool/consumer exec playwright install chromium`.

## Archive installation

Root `pnpm check:package` builds/packs the library and runs publint and attw on
`/tmp/thread-spool.tgz`. The [CI workflow](../../.github/workflows/check.yml) copies
this app outside the repository, replaces `workspace:*` with that archive,
installs dependencies with npm and runs the same non-browser checks. Direct
consumer dependency versions are pinned; npm resolves transitive dependencies
normally. No custom dependency graph or emitted-artifact parsers are involved.
The workspace browser suite runs once, and the archive's SSR test additionally
runs on Node 22.0.0. All development/tooling checks use Node 24.15+.

## Comment-tree fixture

The framework-independent fixture runtime in [src/fixture/runtime.ts](src/fixture/runtime.ts)
owns an exact adapter, data and request simulation. The React harness in
[src/workbench/DiscussionHarness.tsx](src/workbench/DiscussionHarness.tsx) coordinates
adapter and provider replacement. Live viewer, latency, appearance and library
configuration changes preserve data; seed changes and Reset data start a fresh
generation while preserving selected settings. Failure commands target a single
operation, and a bounded journal records starts and outcomes. Short reply slices,
scoped continuations and cancellation remain available to fixture/source tests.
