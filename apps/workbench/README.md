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

## Performance panel

Open a story in Canvas view and select **Performance** in the addon panel to see
frame timing, interaction responsiveness, long tasks, memory and React render metrics.
The panel monitors all stories and adds measurement overhead. Use the production
consumer for baseline browser traces; ordinary production React builds do not emit
React Profiler measurements.

## Component stories

[src/components/](src/components/) contains stories importing private library
components. Story discovery is recursive under `src/`; add stories beside their
workbench presentation/support files. Use per-story decorators for any required
provider or layout setup, and small explicit props for component states. The full
fixture remains for discussion playgrounds. Source imports are confined to this
app and do not create public library exports.

Component stories cover loading/feedback, navigation, card headers/footers, reply
loading, and default content. The controlled main form view renders without client
providers and retains typed input when unrelated controls change. Session stories use only the session context and simulate host session updates. The
composer preserves current auth placement through the form header slot. Connected form
and card stories share a small provider wrapper using the existing fixture runtime,
including its request failures and disposal lifecycle. They exercise actual reply/edit
submission, pending/error states, cancellation, completion, deletion failure, deleted
cards, and highlights. Sign-in-required is a connected main-form example.

Component stories wrap in the library root class through the
[shared decorator](src/components/withThreadSpoolRoot.tsx), so theme variables
and component-layer styles also apply outside a full discussion.

Thread state stories use the discussion harness for collapsed/nested replies,
capped indentation, and reply-read failures. These retain real collection behavior
rather than introducing presentation-only query state. Component imports stay private
to the workbench; none extends the package exports.

## Workbench

**Discussion / Playground** renders one configurable discussion.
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
Alice is the discussion author and moderator. Guests can post while guest
posting is enabled but receive no edit or delete affordances.

The preview retains **Reset data** to rebuild the fixture while preserving selected
settings. This is separate from Storybook's reset-controls action.

Stories are grouped by purpose:

- **Discussion / Playground** and **Independent instances** support exploration;
  **Stress test** is the same playground at the largest fixture the workbench
  builds, for layout cost and drawing behaviour under load.
- **Discussion / Direction** renders the same tree in a left-to-right and a
  right-to-left document. Nothing in the drawing knows about direction: the grid
  tracks and the strokes use logical properties, so the gutter and the corridor
  move to the inline end and each elbow turns the other way. Compare the two to
  see the mirrored stem and branches.
- **Discussion / States** contains Empty, Loading and Signed out. Loading holds
  requests until the story is unmounted; it does not depend on a long timer.
  Crashed uses a host component that throws during render so the discussion's
  error boundary and its retry action can be inspected.
- **Discussion / Errors** prepares a failed comment read, reply read, submission,
  edit or deletion and stops there. Viewer Policy shows multiple cards with one
  policy-request diagnostic in the browser console and no edit/delete controls
  or failure banner. Its setup survives Strict Mode cancellation when cards mount
  after root loading. Inspect the error, preserved draft or preview,
  then retry manually. Additional examples cover sign-in, rate limits, a missing
  comment, an explicit custom message and an unknown-error fallback.
- **Discussion / Recovery** runs Submission retry, Comment loading retry and Reply
  loading retry through failure and successful recovery.

Errors use the library's built-in wording unless the story explicitly demonstrates
an adapter-supplied custom message. Each error story fails one matching operation;
a manual retry can succeed. A one-shot invalid-continuation error automatically
restarts the reply sequence, so it is not presented as a persistent error state. Reload the story to replay its preparation. **Reset data** replaces the runtime and restores its initial failure, but does not rerun
the story's play function.

Open **Interactions** to inspect named steps and assertions, pause or step through
a flow, or replay it. Error and recovery stories use awaited `userEvent` and
`expect` from Storybook's testing APIs. Playground and the static state stories
have no scripted interactions, so their Interactions panel remains empty.
Failure arming and journal clearing remain fixture APIs rather than preview controls.

Actions logs `fixture request` events with the instance, operation, arguments,
and start/success/error/cancellation outcome. The runtime retains the latest
200 operations. Unavailable failures exercise the library's automatic read retries;
ordinary fixture read failures exercise manual recovery. Aborting an already
started matching call consumes its one-shot failure.

During development, each provider renders TanStack Query Devtools using its
internal client through context. Each instance places its toggle in the top-right
corner, outside the discussion flow, and the panel overlays the instance instead
of reserving page space. A single instance opens the panel at the bottom; the
comparison instances open theirs from the left and right edges so they stay
distinct. React Query and Devtools are pinned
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
[Story files](src/discussion/stories/) separate Playground, States, Errors and
Recovery. [Shared configuration](src/discussion/stories/shared.tsx) owns grouped
Controls, render wiring and Actions observers; [interaction helpers](src/discussion/stories/interactions.ts)
prepare real UI states for Errors and Recovery. These use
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
A pending reply-size limit applies to the next successful reply read and survives
a failed or cancelled attempt. Arming a newer limit supersedes earlier limits,
including those held by requests still in flight.

## Checks

```bash
pnpm --filter @thread-spool/workbench check
pnpm --filter @thread-spool/workbench test:browser
```

`typecheck` checks source stories and tooling with strict source checks; it skips
declaration-file checking for development dependencies. Strict public declaration
checks belong to the verification consumer. `test` runs fixture behavior
and contract checks. `build` produces static Storybook output in `production/`.
`test:browser` rebuilds that output, serves it on port 4173 and checks Controls, Actions, reset/lifetime
behavior, recovery play functions and their Interactions steps, and component stories.
The workbench's `lint` command checks TypeScript and fixture test JavaScript using
the root ESLint configuration, and is included in the workbench `check`.
`test:browser:built` runs the same browser checks against an existing build;
root `test:browser` uses it to reuse the output from `check:projects` in the full gate.

The source aliases in [Vite](vite.config.ts) and [TypeScript](tsconfig.bundler.json)
resolve the library entry, stylesheet and internal paths consistently. Source
components, providers and Devtools share the same React and Query contexts.
The fixture's native Node tests use the workspace library dependency; build the
library before running those tests independently.

Public bundler/NodeNext declarations, SSR, package browser behavior and independent
archive installation are owned by [apps/consumer](../consumer/README.md), not the
Storybook build.
