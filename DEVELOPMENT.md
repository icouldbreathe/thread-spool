# Developing Thread Spool

Start here to develop the library: setup, everyday commands, and task-based documentation routing.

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
`apps/workbench/` owns source-based Storybook stories, its fixture and story checks.
`apps/consumer/` owns built-package type, SSR, adapter and browser verification.
`examples/supabase/` owns the private live backend integration and its tests. The private root coordinates standard tools;
there is no custom `scripts/` directory. Projects declare their own dependencies
and share one pnpm lockfile.

| Command | Description |
| --- | --- |
| `pnpm dev:supabase` | Build/watch the library and run the private Supabase example starting on port5174 |
| `pnpm dev` | Run source-based Storybook on port 5173; source and style changes refresh directly |
| `pnpm dev:consumer` | Build/watch the library and run the verification consumer on port 5175 |
| `pnpm build` | Typecheck and build library ESM, declarations and CSS |
| `pnpm test` | Run library tests and mocked Supabase example adapter tests |
| `pnpm lint:workbench` | Lint workbench TypeScript source, configs and type/browser fixtures using the root ESLint configuration |
| `pnpm lint:consumer` | Lint public consumer source, configs and type/browser fixtures |
| `pnpm format` | Format authored code, tests, styles and configuration with Prettier |
| `pnpm format:check` | Report unformatted files without rewriting them |
| `pnpm check` | Formatting, library build/tests/types/lint, app lint, workbench/consumer/example checks and builds, then both app browser suites |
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

The [package-delivery reference](docs/development/reference/package-delivery.md#verification)
explains workspace and independent archive checks, runtime support, and their
ownership. See the [workbench guide](apps/workbench/README.md) for story development and the [consumer guide](apps/consumer/README.md) for package verification.

## Find the right document

| Task | Starting material |
| --- | --- |
| Orient in the codebase or change boundaries | [Architecture overview](docs/development/ARCHITECTURE.md), then relevant decisions |
| Change comment data, policy, pagination or mutation behavior | [Comment-model reference](docs/development/reference/comment-model.md) |
| Implement a host adapter or session integration | [Integration reference](docs/development/reference/integration.md) |
| Change SSR, initial rendering or browser lifecycle behavior | [Rendering reference](docs/development/reference/rendering.md) |
| Modify internal component CSS | [Styling guide](docs/development/guides/styling-guide.md) |
| Change supported customization or CSS behavior | [Styling reference](docs/development/reference/styling.md); relevant decisions when changing constraints |
| Change exports, dependencies, runtimes or build output | [Package-delivery reference](docs/development/reference/package-delivery.md) |

[CONTRIBUTING.md](CONTRIBUTING.md) owns workflow and documentation authority.
[Decisions](docs/development/decisions/README.md) record choices and rationale; read the relevant
record for constraints rather than the entire index for every task.
