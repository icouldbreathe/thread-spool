# Development Guide

This guide covers local environment setup, everyday commands, and workflows for working on Thread Spool.

## Prerequisites

- **Node.js**: Use Node.js 24.15.0 or a newer 24.x release as the project's
  development baseline. This satisfies the installed Vite, Vitest, ESLint, and
  jsdom engine requirements; Node.js 20 does
  not satisfy the full development toolchain.
- **pnpm**: The package manager for Thread Spool.

Install dependencies using the locked graph:

```bash
pnpm install --frozen-lockfile
```

## Workspace and commands

`packages/thread-spool/` owns the published library and its source tests.
`apps/consumer/` is the private development app and owns public type, SSR,
mock-adapter and browser tests. The private root coordinates standard tools;
there is no custom `scripts/` directory. Projects declare their own dependencies
and share one pnpm lockfile.

| Command | Description |
| --- | --- |
| `pnpm dev` | Build the library, then run its watcher and the consumer server in parallel; Ctrl-C stops both |
| `pnpm build` | Typecheck and build library ESM, declarations and CSS |
| `pnpm test` | Run library tests |
| `pnpm check` | Library tests/types/lint, library build, consumer checks/build, then Playwright |
| `pnpm check:package` | Build and pack the library as `/tmp/thread-spool.tgz`, then run publint and attw's ESM-only profile |

Project-level commands remain available for focused work, for example:

```bash
pnpm --filter @icouldbreathe/thread-spool test:watch
pnpm --filter @thread-spool/consumer typecheck
```

## Package verification

Install Chromium once, then run the two checks:

```bash
pnpm --filter @thread-spool/consumer exec playwright install chromium
pnpm check
pnpm check:package
```

`pnpm check` covers source behaviour, strict public declarations under bundler
and NodeNext resolution (`skipLibCheck: false`), loading/seeded SSR, the fixture
adapter, and production browser interactions, themes and reduced motion.
`pnpm check:package` uses the actual pnpm archive with publint and attw to check
package metadata, export targets and type resolution. It leaves
`/tmp/thread-spool.tgz` outside the repository for inspection. Publish only from
`packages/thread-spool/`; the root and consumer are private.

The [check workflow](.github/workflows/check.yml) also copies the consumer to a
fresh directory outside the workspace, replaces its library dependency with that
archive, installs with npm, and runs the consumer's type, SSR, adapter and build
checks. The browser suite runs once in the workspace job. Consumer direct
versions are pinned; the workspace uses frozen pnpm installs. The independent
npm install resolves transitive dependencies normally and generates its own
lockfile, providing an additional installation context without custom lockfile
rewriting or graph comparisons. Registry access is required on a cold cache.

Custom emitted-JS parsing, CSS mapping audits and archive file allowlists have
been retired. Standard validators check package structure; source/SSR/browser
tests check behaviour. See the [consumer guide](apps/consumer/README.md).

Delivery is ESM-only. Any `require()` interoperability depends on
the consumer runtime's `require(esm)` support and applicable export resolution;
the package makes no promise about it. See the
[packaging contract](docs/architecture/target-library.md#package-delivery) and
[package verification decision](docs/decisions/0009-consumer-and-archive-verification.md)
for verification ownership.

The tested library SSR minimum is Node 22.0.0, separate from the Node 24.15+
development toolchain. CI runs the installed archive's SSR test on both the
development runtime and Node 22.0.0. To repeat the minimum check locally after
building, run the consumer's `tests/package-ssr.mjs` with an installed Node 22
binary. The consumer's development tools and other checks require Node 24.15+.

Build syntax targets are fixed at Chrome/Edge 124, Firefox 125, Safari 17.4 and
Node 22. CSS targets live in `css.lightningcss.targets` in `packages/thread-spool/tsdown.config.ts`;
JS targets are configured separately. These transforms add no runtime polyfills.

## Related Documentation

- [CONTRIBUTING.md](CONTRIBUTING.md): Workflow guidelines, branch standards, and PR expectations.
- [AGENTS.md](AGENTS.md): Operating rules and execution context for coding agents.
- [docs/](docs/): Maintained architecture and decisions; see CONTRIBUTING.md for shared work.

## Styling development

Internal presentation uses CSS Modules grouped by UI responsibility under
`packages/thread-spool/src/react/ui/`: discussion, comments (with card and thread subareas), forms,
navigation, feedback, and primitives. Each area/subarea owns a nearby module
such as `comments/card/card.module.css`, imported as `styles`. Card components
may additionally import their prose module as `proseStyles`. Only
`primitives/primitives.module.css` is shared across areas, for icon controls and
visually hidden text. Other areas reuse components or root tokens rather than
private sibling styles. Keep `styles/` for layer order, theme, baseline and
shared control transitions. Shared geometry and lifecycle/motion timings come
from `ui/utils/layout.ts` and `ui/utils/motion.ts`; keep CSS and JavaScript values
coordinated through the existing private root variables.

Use short local role names; audit collisions before combining modules (for
example, distinguish collapsed replies from collapsed branches). Keep states
beside their base styles and reduced-motion overrides with their motion owner.
CSS Modules do not remove same-element precedence requirements: avatar base
rules precede fallbacks, skeleton shape rules precede circular-avatar overrides,
and branch variants precede collapsed-branch overrides. Use explicit file imports
without area barrels or forwarding modules. The
[styling contract](docs/architecture/target-library.md#ownership-and-cascade)
defines area ownership and dependency rules.

Every module imports `styles/layers.css` using a relative path, then places its
rules in `@layer thread-spool.components`. Scope descendants with
`:where(:global(.thread-spool-root))` so semantic element rules remain local to
the owning discussion. Keep nesting shallow and write one declaration per line.

```css
@import "../styles/layers.css";

@layer thread-spool.components {
  :where(:global(.thread-spool-root)) {
    .header {
      display: flex;
      gap: var(--_thread-spool-space-sm);
    }
  }
}
```

Compose module classes with the stable public hooks (`thread-spool-root`,
`thread-spool-comment`, `thread-spool-form`, `thread-spool-reply`, and
`thread-spool-prose`) and any supplied host classes. Forward the complete class
string to replacement components. Generated module names are implementation
details. Keep public theme inputs and private design variables root-local;
consumers still import one `@icouldbreathe/thread-spool/style.css` file and need
no CSS Modules configuration.

Use `pnpm dev` for the styling gallery at `/`. Library TypeScript and CSS
changes rebuild through tsdown watch and refresh the consumer automatically.
The consumer offers narrow container sizes, two independent themes, nested
replies, semantic prose, viewer and guest forms, loading, empty, and failure
states. The consumer watches real built output; no source aliases are used. See the
[styling contract](docs/architecture/target-library.md#styling-contract) for the
public customization rules.
