# Development Guide

This guide covers local environment setup, everyday commands, and workflows for working on Thread Spool.

## Prerequisites

- **Node.js**: Modern active LTS (v20+ recommended).
- **pnpm**: The package manager for Thread Spool.

Install dependencies using the locked graph:

```bash
pnpm install --frozen-lockfile
```

## Available Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the local Vite development server for interactive UI work |
| `pnpm build` | Check TypeScript, build the Vite library/CSS bundle, emit public-entry declarations, then finalize declarations: remove CSS imports and rewrite import specifiers to ESM-resolvable paths |
| `pnpm dev:consumer` | Serve the isolated built-package consumer at `/consumer.html`; run `pnpm build` first and restart this server after rebuilding |
| `pnpm verify:consumer` | Check public CSS/declaration artifacts and type-check the separate consumer with library checking enabled |
| `pnpm test` | Run the Vitest regression test suite |
| `pnpm test:watch` | Run Vitest in interactive watch mode |
| `pnpm test:summary` | Run Vitest with concise, minimal output |
| `pnpm lint` | Run ESLint checks across source and test files |
| `pnpm verify` | Run test suite, TypeScript compilation, and ESLint checks |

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
