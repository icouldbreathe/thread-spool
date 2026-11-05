# Storybook workbench

This private app is the sole interactive development workbench. It imports
`@icouldbreathe/thread-spool` and its public stylesheet from built output,
with no private library imports or source aliases.

From the repository root, use `pnpm dev`. The library builds first, then pnpm
runs its watcher and Storybook in parallel. Storybook starts at
[localhost:5173](http://127.0.0.1:5173). Changes to built package TypeScript and
CSS refresh the preview. Ctrl-C stops both processes. To use another port while
a library watcher is running:

```bash
pnpm --filter @thread-spool/workbench dev --port 5175
```

## Workbench

**Workbench / Discussion / Playground** renders one configurable discussion.
The Controls panel groups appearance, viewer, data setup, requests, pagination,
content and freshness settings. Theme, viewer and customization are independent.
Discussion width controls the host column; Storybook's viewport toolbar controls
the browser viewport.

**Independent instances** renders two discussions with separate runtimes,
providers and caches. Controls apply to the first discussion; width applies to
both for comparison. The second starts with a guest viewer, night theme and
custom Avatar, and its sign-in/out actions remain independent.

Live changes to viewer, latency, appearance and library configuration preserve
the runtime and data. Configuration changes follow normal package query/reveal
behavior. Data setup controls are marked as rebuilding the fixture: changing
counts, nesting, author/deleted-parent samples or root-total inclusion creates
a fresh runtime and provider, clearing local input, writes, navigation, cache,
armed failures and the fixture journal.

The preview's command strip provides:

- **Reset data:** rebuild the selected data while preserving all selected settings.
  This is separate from Storybook's reset-controls action.
- **Failure target / Failure kind / Arm failure:** fail the next matching operation
  once. Targets include roots, replies, continuation, viewer policy and each write.
  Arming another failure replaces the previous one. Cached data does not issue
  an adapter call, so it does not consume the failure. Navigate to an uncached page
  or start the relevant operation to exercise it.
- **Clear armed failure:** disarm without changing data.
- **Clear fixture journal:** clear the runtime's retained request history. The
  Actions panel has its own native clear control.

Actions logs `fixture request` events with the instance, operation, arguments,
and start/success/error/cancellation outcome. The runtime retains the latest
200 operations. Unavailable failures exercise the library's automatic read retries;
ordinary fixture read failures exercise manual recovery. Aborting an already
started matching call consumes its one-shot failure.

During development, each provider renders TanStack Query Devtools using its
internal client through context. The first opens from the bottom-left corner;
the second opens from the bottom-right. React Query and Devtools are pinned
workbench development dependencies. Shared Vite deduplication/prebundling keeps
the linked package and Devtools on the same Query context. Devtools load only
during development and are excluded from the production static build.

Live backend configuration belongs to the private Supabase example.

## Fixture structure

[src/fixture/runtime.ts](src/fixture/runtime.ts) exposes one stable adapter and
explicit controls. Sample content lives in [data.ts](src/fixture/data.ts),
canonical collections/writes in [store.ts](src/fixture/store.ts), and latency,
cancellation, failure matching and observation in [requests.ts](src/fixture/requests.ts).
These modules have no React or Storybook dependency. Their adapter contract
tests live in this project; library source tests use independent local adapters.

The [React harness](src/discussion/DiscussionHarness.tsx) coordinates runtime and
provider replacement. [Fixture commands](src/discussion/FixtureCommands.tsx) own
the failure selectors, reset action and request-state subscription.
[Typed stories](src/discussion/Discussion.stories.tsx) use
Storybook's supported CSF 3 format, grouped args, a small `useArgs` bridge and
named Actions spies. Storybook is pinned to 10.5.0 because the 10.6 declaration
bundle breaks strict declaration checking (see the related
[upstream report](https://github.com/storybookjs/storybook/issues/32482)).
[Preview configuration](.storybook/preview.ts) imports public CSS;
[main configuration](.storybook/main.ts) selects the React/Vite framework.

Default data contains 24 roots, 45 oldest-first replies beneath the first root,
a five-node nested branch, timestamp ties, semantic prose and a deleted parent.
The deleted-parent sample uses the third root and requires at least one reply.
Zero and small datasets remain valid. Root previews never initiate nested reads.
Continuation tokens are scoped offset positions; writes can shift offsets.
Short/empty reply slices are explicit fixture controls, not library interfaces.

## Checks

Root `pnpm check` verifies formatting, builds the library, then runs workbench
lint and these checks:

- `lint:workbench` (workspace root): ESLint for workbench source, Storybook/tool
  configuration and browser/type fixtures.
- `typecheck`: strict bundler, NodeNext and tooling/browser-test configurations.
  Browser CSS declarations and Storybook preview code stay out of NodeNext/SSR;
  `skipLibCheck` remains false.
- `test:ssr`: skeleton rendering in both provider modes, public exports and
  stylesheet resolution, without browser globals, CSS loaders or adapter calls.
- `test:adapter`: canonical collection/write behavior, fixture controls,
  cancellation, failure matching and observation.
- `build`: the normal complete Storybook static build, written to `production/`.
- `test:browser`: Playwright serves that production output. Most package behavior
  tests use stable preview URLs; a small manager suite checks Controls, Actions,
  viewer synchronization and story isolation.

```bash
pnpm --filter @thread-spool/workbench check
pnpm --filter @thread-spool/workbench exec playwright install chromium
pnpm --filter @thread-spool/workbench test:browser
```

Example direct preview:
[Playground](http://127.0.0.1:5173/iframe.html?id=workbench-discussion--playground&viewMode=story).
Serializable settings can be initialized with Storybook's
[`args` URL parameter](https://storybook.js.org/docs/writing-stories/args#setting-args-through-the-url).
Tests wait for rendered public UI rather than private Storybook state.

## Archive installation

Root `pnpm check:package` builds/packs the library and runs publint and attw on
`/tmp/thread-spool.tgz`. The [CI workflow](../../.github/workflows/check.yml) copies
this consumer outside the repository, replaces `workspace:*` with that archive,
installs independently with npm and runs the same non-browser checks. It sets
`PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=false` so pnpm runs those scripts against
the npm-installed tree without an automatic reinstall. Direct
consumer dependency versions are pinned; npm resolves transitive dependencies
normally. The browser suite runs once in the workspace job. Archive SSR also
runs on Node 22.0.0; development and tooling use Node 24.15+.

The workspace's version-scoped esbuild build approval supplies Storybook's
required binary setup during pnpm installation. Independent npm archive checks
keep their existing `--ignore-scripts` installation; the binary comes from the
platform optional dependency.
