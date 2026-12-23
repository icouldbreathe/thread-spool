---
title: Private projects around the library, and the mock adapter in its behavior tests
type: decision
id: ADR-0033
status: approved
date: "2026-12-22"
supersedes:
  - ADR-0030
---

# Decision 0033: Private projects around the library, and the mock adapter in its behavior tests

## Status and scope

Approved on 2026-12-22. Supersedes
[ADR-0030](https://github.com/icouldbreathe/thread-spool/blob/64ea12c25b256ee2dd3974eacb8c4e520d850f73/docs/development/decisions/0030-shared-mock-adapter-package.md).

Covers the private projects that develop, test and explain the library, and which of
them may use the shared mock adapter. The one change from ADR-0030 is that the library's
behavior tests may use it. The rest is carried forward.

## Context

ADR-0030 moved the workbench's in-memory backend into a private package, because the
docs site needed the same backend and a copy would drift. It kept library tests away
from that package, but gave no reason. The rule came from ADR-0015, when the backend was
still part of the workbench app.

Library tests that show what a reader sees need a backend that sorts, pages, keeps
writes and leaves tombstones. Without the mock adapter, each test file builds its own
partial one, and a complete one would be the copy that ADR-0030 set out to avoid.

The mock adapter depends on the library, as any host's adapter does: it implements the
library's contract and throws its `ThreadSpoolError`. That direction is correct, but it
has two effects on library tests:

- Library tests run the source, while the library's package name resolves to the built
  package. The mock adapter imports the library by that name, so the tests would load
  both. An error from one copy is not an `instanceof` the other's `ThreadSpoolError`,
  and the built copy can be out of date.
- If the library declared the mock adapter as a dependency, the two would depend on each
  other.

## Decision

Keep one published library, the private apps, the shared private mock adapter and the
optional backend example, in one pnpm workspace with one lockfile. Each project declares
its dependencies, except for the test alias below.

### Mock adapter

`packages/mock-adapter` holds the in-memory `ThreadSpoolAdapter`, its seed helpers and a
Markdown renderer with raw HTML disabled. It is never published. It exports TypeScript
source with no build step, and depends on the library only as a peer and development
dependency. Its permissions are fixed. Whoever uses it supplies the seed data, the viewer
and any request wrapper.

| Code | May use the mock adapter |
| --- | --- |
| Workbench and docs site | Yes |
| Library behavior tests, in `packages/thread-spool/test/behavior/` | Yes |
| All other library tests | No. They use local data and hand-written responses |
| Library source | No |
| Consumer | No |

Behavior tests test the library through its public entry, as a host and a reader use
it. For them:

- The library's test and type configurations map the mock adapter's name to its source,
  and the library's package name to `src/index.ts`. The library's manifest does not list
  the mock adapter.
- A test checks that the mock adapter's errors are instances of the source's
  `ThreadSpoolError`. It fails if the tests load a second copy of the library.
- One test helper creates the adapter. Tests do not import the package themselves.
- A test that needs other permissions replaces `getViewer`. The mock adapter does not
  gain options that only library tests need.

A lint rule rejects an import of the mock adapter from library source.

### Workbench

`apps/workbench` is the one Storybook, for component stories and discussion development.
It runs the library from source, and is the only app that may import the library's
private modules. It holds its own datasets, viewers, delays, held requests, simulated
failures and story interactions.

### Consumer

`apps/consumer` is a small Vite app that uses only the library's built public exports and
stylesheet, with no source aliases. It checks the public types under bundler and NodeNext
resolution, server rendering in both provider modes, and browser behavior in a production
build. It has its own small adapter and data, and its browser tests may control that
adapter's failures.

CI copies the consumer outside the workspace, installs the packed library with npm, and
runs the same checks and build there, without the browser tests. Public type checks keep
`skipLibCheck: false`, and server rendering runs on the minimum supported Node version.
Each app's browser tests run once, in the workspace.

## Alternatives and consequences

- **A second in-memory backend in the library's tests** would need no alias. It would
  repeat the mock adapter's sorting, paging and tombstones, and need tests of its own.
- **Mocked responses in every test** give exact control, and stay the rule for tests of
  races, retries and the cache. In behavior tests they hide the point of the test, and
  they can describe a backend that could not exist.
- **The mock adapter as a declared development dependency** would make the two packages
  depend on each other, and would still load the built library.
- **Behavior tests in the mock adapter or the workbench** would avoid the alias, but
  would move the library's main tests out of the library.
- **The mock adapter inside the library package** would need no alias in library tests.
  The docs site uses the built library, so it would load the two copies instead, and the
  library would gain the demo's Markdown dependency.
- **The mock adapter in the consumer** would break its installation from the archive
  alone, because npm cannot resolve a private workspace package. The consumer's own
  adapter also shows that a host can write one against the public types.

The accepted costs are:

- A change to the mock adapter can break library tests.
- If the mock adapter and the library share a wrong assumption, a behavior test can pass
  when it should fail. Tests with hand-written responses, and the consumer's separate
  adapter, limit this.
- The alias is set in both the test and the type configuration, and the two must match.
  The error class test covers only the test configuration.

## Evidence and related decisions

- [Architecture](../ARCHITECTURE.md#projects) and [package
  delivery](../reference/package-delivery.md#verification)
- [Mock adapter](../../../packages/mock-adapter/README.md),
  [workbench](../../../apps/workbench/README.md) and
  [consumer](../../../apps/consumer/README.md)
- [Check workflow](../../../.github/workflows/check.yml)
- [ADR-0008](https://github.com/icouldbreathe/thread-spool/blob/d86c607f76022928f9616b1b5bc756b9645770e9/docs/development/decisions/0008-package-delivery.md): package delivery
