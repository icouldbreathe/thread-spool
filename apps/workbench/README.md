# Storybook workbench

This private app owns one source-based Storybook for component stories and
discussion development. Vite and TypeScript resolve library imports to source.
Public-package verification belongs to [the consumer](../consumer/README.md).

From the repository root, use `pnpm dev`. Storybook starts at
[localhost:5173](http://127.0.0.1:5173), and source TypeScript/CSS changes refresh
the preview directly. No library build or watcher is needed. For another port:

```bash
pnpm --filter @thread-spool/workbench dev --port 5176
```

## Component stories

[src/components/](src/components/) contains stories importing private library
components. `Components / Throbber` is the initial example. Story discovery is
recursive under `src/`; add stories beside their workbench presentation/support
files. Use per-story decorators for any required provider or layout setup, and
small explicit props for component states. The full fixture remains for discussion
playgrounds. Source imports are confined to this app and do not create public
library exports.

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
the fixture journal and any pending failure; recovery stories restore their initial failure setup.

The preview retains **Reset data** to rebuild the fixture while preserving selected
settings. This is separate from Storybook's reset-controls action.

Three recovery stories configure one-shot fixture failures and run a `play`
function automatically after rendering:

- **Failed submission and retry:** submit a draft, verify that failure preserves
  the input, then post it successfully.
- **Failed root read and retry:** show the loading error and recover through the
  discussion's retry action.
- **Failed reply read and retry:** retain the existing preview after a failed
  reply read, then load more replies successfully.

Open **Interactions** to inspect the named steps and assertions, pause or step
through the flow, or replay it. These stories use awaited `userEvent` and `expect`
from Storybook's testing APIs. Each runtime starts with its story's failure setup;
resetting data restores that setup too. The Playground has no scripted interactions,
so its Interactions panel remains empty. Failure arming and journal clearing remain
fixture APIs for stories/tests rather than controls in the preview.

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
provider replacement. [Fixture commands](src/discussion/FixtureCommands.tsx) provide
the reset action.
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

```bash
pnpm --filter @thread-spool/workbench check
pnpm --filter @thread-spool/workbench test:browser
```

`typecheck` checks source stories and tooling. `test:adapter` runs fixture behavior
and contract checks. `build` produces static Storybook output in `production/`.
`test:browser` serves it on port 4173 and checks Controls, Actions, reset/lifetime
behavior, recovery play functions and their Interactions steps, and component stories. Root `lint:workbench` lints app TypeScript.

The source aliases in [Vite](vite.config.ts) and [TypeScript](tsconfig.bundler.json)
resolve the library entry, stylesheet and internal paths consistently. Source
components, providers and Devtools share the same React and Query contexts.
The fixture's native Node tests use the workspace library dependency; build the
library before running those tests independently.

Public bundler/NodeNext declarations, SSR, package browser behavior and independent
archive installation are owned by [apps/consumer](../consumer/README.md), not the
Storybook build.
