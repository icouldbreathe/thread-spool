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
| `pnpm build` | Run TypeScript compilation (`tsc -b`) and build the Vite library bundle |
| `pnpm test` | Run the Vitest regression test suite |
| `pnpm test:watch` | Run Vitest in interactive watch mode |
| `pnpm test:summary` | Run Vitest with concise, minimal output |
| `pnpm lint` | Run ESLint checks across source and test files |
| `pnpm verify` | Run test suite, TypeScript compilation, and ESLint checks |

## Related Documentation

- [CONTRIBUTING.md](CONTRIBUTING.md): Workflow guidelines, branch standards, and PR expectations.
- [AGENTS.md](AGENTS.md): Operating rules and execution context for coding agents.
- [docs/](docs/): Technical architecture, decisions, roadmaps, and historical research.
