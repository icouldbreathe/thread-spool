---
title: Package delivery
type: reference
---

# Package delivery

This reference describes package exports, dependencies, build output and verification.
See the [development guide](../../../DEVELOPMENT.md) for commands.
[ADR-0034](../decisions/0034-package-delivery-and-browser-minimums.md) and
[ADR-0033](../decisions/0033-mock-adapter-in-library-behavior-tests.md) record the rationale.

## Key source modules

- [Library manifest](../../../packages/thread-spool/package.json), [public
  index](../../../packages/thread-spool/src/index.ts) and [client
  module](../../../packages/thread-spool/src/client.ts): exports, dependencies and
  package contents. Export components and hooks from the client module.
- [Build config](../../../packages/thread-spool/tsdown.config.ts): syntax targets,
  externals and CSS extraction.
- [CI workflow](../../../.github/workflows/check.yml): workspace and archive
  verification.
- [Publish workflow](../../../.github/workflows/publish.yml): releases to npm.
- [Consumer](../../../apps/consumer/README.md): checks against the public package.

## Output and exports

The repository publishes one package, `@icouldbreathe/thread-spool`. It has these
exports:

| Export | Contents |
| --- | --- |
| Root | Components, hooks, errors and types |
| `./schema` (optional) | Zod validators, and the edit, delete and reply rule for servers |
| `./style.css` | The complete stylesheet |

- Output is ES modules (ESM) only. The package does not promise support for `require()`.
- Components and hooks build into their own module, which starts with `"use client"`,
  so React Server Components frameworks can import them. The root entry, its error
  helpers and `./schema` have no directive, so server code can call them. The [build
  config](../../../packages/thread-spool/tsdown.config.ts) adds the directive, and the
  consumer's package SSR test checks it.
- JavaScript does not inject CSS. Consumers import the stylesheet themselves.
- Declarations resolve under bundler and NodeNext resolution.
- The root entry needs no browser globals or CSS loader, so it can render on a server.
- Source layout, generated module names and build tooling are private.

## Dependencies

- **React and React DOM** are peers.
- **React Query** is an ordinary dependency. Each provider owns its client, public types
  expose no TanStack types, and hosts need no React Query of their own.
- **Zod** is always installed, but only `./schema` loads it. The root entry and its
  chunks must not import it, or the consumer's `test:entry` check fails. Declarations
  can still reference Zod types.
- **Backend SDKs** are never dependencies of the library. The [Supabase
  example](../../../examples/supabase/README.md) owns its own.

All of these stay external to the bundle. The
[manifest](../../../packages/thread-spool/package.json) has the version ranges.

React Query Devtools belong to the workbench in development only. They must not reach
library source or a production build.

## Verification

Three gates cover delivery. The [development
guide](../../../DEVELOPMENT.md#workspace-and-commands) describes the commands.

- `pnpm check:full` verifies the workspace, including strict public types, server-side
  rendering (SSR), hydration and browser behavior. CI splits it into three
  jobs: `Lint` for formatting, lint and types, `Test` for tests and builds, and
  `Browser tests` for the story tests and both browser suites.
- `pnpm check:package` packs the library and checks the archive with publint and attw.
- The `Package` job in CI runs `check:package`. It also installs the archive with npm in
  a copy of the consumer, outside the workspace. It then runs the consumer's checks
  there, except lint and the browser suite. This proves that the package works without
  source aliases, workspace links or the pnpm lockfile.

The workbench checks the source, not the package, so a passing workbench does not verify
delivery.

## Runtime support

The library's SSR minimum is Node 22.0.0, and CI runs the archive's SSR test on it. The
development toolchain needs a [newer Node
version](../../../DEVELOPMENT.md#prerequisites).

The library is built for these browsers and later versions:

| Browser | Minimum |
| --- | --- |
| Chrome and Edge | 123 |
| Firefox | 128 |
| Safari | 18 |
| Safari on iOS | 18.3 |

The [build config](../../../packages/thread-spool/tsdown.config.ts) sets them twice, for
JavaScript and for CSS. The build converts syntax only and adds no polyfills. The
consumer's browser tests run in recent versions of Chromium, Firefox and WebKit, not in
these versions. WebKit is close to Safari, but not the same.

The library also uses some features that are newer than these minimums. Each is optional:

| Without | Result |
| --- | --- |
| Customizable `select` | The open sort list has the system's look |
| Anchor positioning | The form help opens in the centre of the page |
| Interest invokers | The form help opens on a press, not on hover or focus |
| `field-sizing` | The comment box does not grow with its text |
| `text-box` | Some labels sit slightly off centre |
| `:open` | The sort menu's label does not stay highlighted while its list is open |

Publish only from `packages/thread-spool/`. Every other project is private.
