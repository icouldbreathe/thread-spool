---
title: Package delivery
type: reference
---

# Package delivery

This reference describes package exports, dependencies, build output and verification responsibilities.
See the [development guide](../../../DEVELOPMENT.md) for setup/commands, [rendering](rendering.md)
for SSR usage, and [styling](styling.md) for the stylesheet API. The rationale is in
[ADR-0008](../decisions/0008-package-delivery.md) and
[ADR-0009](../decisions/0009-consumer-and-archive-verification.md).

## Key source modules

- [Library manifest](../../../packages/thread-spool/package.json) and [public index](../../../packages/thread-spool/src/index.ts): exports, peer dependencies and stylesheet side effects.
- [Build config](../../../packages/thread-spool/tsdown.config.ts): JS/CSS syntax targets, externals, ESM, declarations and CSS extraction.
- [Root commands](../../../package.json), [workbench manifest](../../../apps/workbench/package.json) and [check workflow](../../../.github/workflows/check.yml): workspace/archive verification and runtime matrix.
- [Consumer bundler config](../../../apps/workbench/tsconfig.bundler.json), [NodeNext config](../../../apps/workbench/tsconfig.node-next.json), [type fixture](../../../apps/workbench/tests/contract.tsx), [NodeNext fixture](../../../apps/workbench/tests/node-next.mts), [SSR test](../../../apps/workbench/tests/package-ssr.mjs), [adapter test](../../../apps/workbench/tests/adapter.test.mjs) and [browser tests](../../../apps/workbench/tests/browser/discussion.spec.ts): public integration surfaces.

The consumer uses Storybook as its interactive shell and static production build.
Its [fixture runtime](../../../apps/workbench/src/fixture/runtime.ts) owns simulation;
the [React harness](../../../apps/workbench/src/discussion/DiscussionHarness.tsx) owns
provider lifetimes, and [CSF 3 stories](../../../apps/workbench/src/discussion/Discussion.stories.tsx)
connect Controls/Actions. Public type and SSR checks remain independent of the
Storybook preview environment. Playwright exercises the static preview URLs and
a small set of manager interactions. The independent archive consumer runs the
same non-browser checks, including its Storybook build.

## Output and exports

One published package, `@icouldbreathe/thread-spool`, exposes a root with `types`
pointing to `dist/index.d.ts` and an ESM `import` condition pointing to
`dist/index.js`. The optional `./schema` entry points to `dist/schema.js` and
`dist/schema.d.ts`; `./style.css` points to `dist/style.css`. The manifest includes
`dist` and marks CSS as side-effectful. There is no require condition, CJS, UMD,
AMD or browser-global artifact.

The tsdown build emits ESM, bundled declarations and one complete static
stylesheet. CSS is not injected into JavaScript; consumers import it explicitly.
Source layout, generated module names and build tooling are private. Public
declarations resolve for ESM consumers under bundler and NodeNext resolution;
installed archive checks verify export targets rather than depending on source
aliases or repository files. The SSR entry needs no browser globals or CSS loader.

## Dependencies

Canonical model declarations are inferred from Zod schemas and can reference Zod
types in generated declarations. Model imports used only as types are erased;
the root UI JavaScript entry does not import Zod. Runtime validators remain in
the separate `./schema` entry.

React and React DOM are external peers (`>=19.2`), including runtime subpaths
such as `react/jsx-runtime` and `react/jsx-dev-runtime`. Effect-owned form
completion uses React's `useEffectEvent`, which requires this peer floor. React Query (`^5.102.8`) is
an ordinary implementation dependency, externalized from the ESM bundle. Each
provider owns its client. Public declarations expose no TanStack cache types,
and hosts need no React Query peer dependency.

`@floating-ui/react` and `react-error-boundary` are ordinary implementation
dependencies, also externalized from the ESM bundle. Supabase and Nano Stores
are absent as mandatory runtime dependencies. The private consumer pins React
Query and Devtools as development dependencies. Each Storybook discussion instance has its
own provider and loads Devtools only during development, using its internal
client through shared TanStack context. This fixture does not promise a public
Devtools interface or a single TanStack installation in other hosts. Devtools are absent from production
consumer output and published library source. The consumer uses built public exports;
there is no separate playground or app that imports private source.

Zod is an ordinary dependency used by the optional schema entry and externalized
from its ESM output. The default UI entry does not import the schema implementation
or Zod. Installing the package still installs Zod; importing the UI does not load
it. Schemas are framework-neutral and share the existing public result types.

The private [Supabase example](../../../examples/supabase/README.md) owns its SDK
dependency and runnable app. It has no package/archive verification; only the
library is packed. The controlled consumer has no dependency on that example or
Supabase, preserving independent archive installation.

## Verification

`pnpm check` first verifies formatting with `prettier --check`, then covers
source behaviour and consumer TypeScript lint, strict public declarations under bundler
and NodeNext resolution (`skipLibCheck: false`), skeleton SSR and hydration, the fixture
adapter, and production browser interactions, themes and reduced motion.
`pnpm check:package` uses the actual pnpm archive with publint and attw to check
package metadata, export targets and type resolution. It leaves
`/tmp/thread-spool.tgz` outside the repository for inspection. Publish only from
`packages/thread-spool/`; the root and consumer are private.

The [check workflow](../../../.github/workflows/check.yml) also copies the consumer to a
fresh directory outside the workspace, replaces its library dependency with that
archive, installs with npm, and runs the consumer's type, SSR, adapter and build
checks. That command disables pnpm's automatic dependency reinstall so it
verifies the npm-installed tree. The browser suite runs once in the workspace job. Consumer direct
versions are pinned; the workspace uses frozen pnpm installs. The independent
npm install resolves transitive dependencies normally and generates its own
lockfile, providing an additional installation context without custom lockfile
rewriting or graph comparisons. Registry access is required on a cold cache.

Custom emitted-JS parsing, CSS mapping audits and archive file allowlists have
been retired. Standard validators check package structure; source/SSR/browser
tests check behaviour. See the [workbench guide](../../../apps/workbench/README.md).

Delivery is ESM-only. Any `require()` interoperability depends on
the consumer runtime's `require(esm)` support and applicable export resolution;
the package makes no promise about it. See the
[output description](#output-and-exports) and
[package verification decision](../decisions/0009-consumer-and-archive-verification.md)
for verification ownership.

The tested library SSR minimum is Node 22.0.0, separate from the Node 24.15+
development toolchain. CI runs the installed archive's SSR test on both the
development runtime and Node 22.0.0. To repeat the minimum check locally after
building, run the consumer's `tests/package-ssr.mjs` with an installed Node 22
binary. The consumer's development tools and other checks require Node 24.15+.

Build syntax targets are fixed at Chrome/Edge 124, Firefox 125, Safari 17.4 and
Node 22. CSS targets live in `css.lightningcss.targets` in `packages/thread-spool/tsdown.config.ts`;
JS targets are configured separately. These transforms add no runtime polyfills.
