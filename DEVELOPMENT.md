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

## Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the local Vite development server for interactive UI work |
| `pnpm build` | Check source and build-config TypeScript, then emit ESM, bundled declarations and one minified stylesheet through tsdown |
| `pnpm dev:consumer` | Serve the isolated built-package consumer at `/consumer.html`; run `pnpm build` first and restart this server after rebuilding |
| `pnpm verify:consumer` | Pack and validate the package, install an isolated consumer, check SSR and NodeNext/bundler types, and build its production browser assets |
| `pnpm test` | Run the Vitest regression test suite |
| `pnpm test:watch` | Run Vitest in interactive watch mode |
| `pnpm test:summary` | Run Vitest with concise, minimal output |
| `pnpm lint` | Run ESLint checks across source and test files |
| `pnpm verify` | Run test suite, TypeScript compilation, and ESLint checks |

## Package verification

For build or packaging changes, run these commands sequentially:

```bash
pnpm verify
pnpm build
pnpm verify:consumer
```

`pnpm verify` checks source tests, TypeScript, and ESLint. It does not build or
load published artifacts. The node-environment SSR suite imports source through
`@/index`; it does not prove that the built package imports or renders safely.
`pnpm verify:consumer` requires a completed build. It creates an archive with
pnpm, runs publint and attw's ESM-only profile, and installs the archive and
explicit peers into a fresh temporary directory outside the repository. npm
requires registry access or a populated temporary cache. Both NodeNext and
bundler consumers check library declarations (`skipLibCheck: false`). The
packed ESM entry renders loading and seeded content without browser globals or
CSS loaders; a production browser build checks peer sharing and stylesheet
retention. The temporary consumer is removed unless
`THREAD_SPOOL_KEEP_CONSUMER=1` is set; its retained path is printed for browser
review. See [consumer guidance](consumer/README.md).

Delivery is ESM-only. Any `require()` interoperability depends on
the consumer runtime's `require(esm)` support and applicable export resolution;
the package makes no promise about it. See the
[packaging contract](docs/architecture/target-library.md#package-delivery) and
[tsdown migration plan](docs/plans/tsdown-migration/plan.md) for acceptance criteria.

The tested SSR minimum is Node 22.0.0, separate from the Node 24.15+ development
toolchain. To repeat the packed SSR checks on that runtime as well as the current
development runtime, provide an installed binary:

```bash
THREAD_SPOOL_SSR_NODE=/absolute/path/to/node22 pnpm verify:consumer
```

Build syntax targets are fixed at Chrome/Edge 124, Firefox 125, Safari 17.4 and
Node 22. CSS targets live in `css.lightningcss.targets` in `tsdown.config.ts`;
JS targets are configured separately. These transforms add no runtime polyfills.

## Related Documentation

- [CONTRIBUTING.md](CONTRIBUTING.md): Workflow guidelines, branch standards, and PR expectations.
- [AGENTS.md](AGENTS.md): Operating rules and execution context for coding agents.
- [docs/](docs/): Technical architecture, decisions, roadmaps, and historical research.

## Styling development

Internal presentation uses CSS Modules grouped by UI responsibility under
`src/react/ui/`: discussion, comments (with card and thread subareas), forms,
navigation, feedback, and primitives. Each area/subarea owns a nearby module
such as `comments/card/card.module.css`, imported as `styles`. Card components
may additionally import their prose module as `proseStyles`. Only
`primitives/primitives.module.css` is shared across areas, for icon controls and
visually hidden text. Other areas reuse components or root tokens rather than
private sibling styles. Keep `styles/` for layer order, theme, baseline and
shared control transitions.

Use short local role names; audit collisions before combining modules (for
example, distinguish collapsed replies from collapsed branches). Keep states
beside their base styles and reduced-motion overrides with their motion owner.
Use explicit file imports without area barrels or forwarding modules. The
[UI area organization plan](docs/plans/ui-area-organization/plan.md) records the
layout and current verification checkpoint.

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

Use `pnpm dev` for source hot reload. For the styling gallery, run `pnpm build`
and `pnpm dev:consumer`, then open `/consumer.html`. The consumer offers narrow
container sizes, two independent themes, nested replies, semantic prose, viewer
and guest forms, loading, empty, and failure states. Rebuild and restart the
consumer server after changing library styles. See the
[styling contract](docs/architecture/target-library.md#styling-contract) for the
public customization rules.
