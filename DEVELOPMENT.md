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
`packages/mock-adapter/` owns the private in-memory adapter shared by the workbench and the docs site demo.
`apps/workbench/` owns source-based Storybook stories, its data and controls, and story checks.
`apps/consumer/` owns built-package type, SSR, adapter and browser verification.
`examples/supabase/` owns the private live backend integration and its database test.
`apps/site/` owns the Astro Starlight user documentation site. The private root coordinates standard tools;
there is no custom `scripts/` directory. Projects declare their own dependencies
and share one pnpm lockfile.

| Command | Description |
| --- | --- |
| `pnpm dev` | Run source-based Storybook on port 5173; source and style changes refresh directly |
| `pnpm dev:consumer` | Build/watch the library and run the verification consumer on port 5175 |
| `pnpm dev:site` | Build/watch the library and run the Starlight documentation site and its demo on port 5176 |
| `pnpm dev:supabase` | Build/watch the library and run the private Supabase example on port 5174 |
| `pnpm build` | Typecheck and build library ESM, declarations and CSS |
| `pnpm test` | Run library tests |
| `pnpm format` | Format authored code, tests, styles and configuration with Prettier |
| `pnpm format:check` | Report unformatted files without rewriting them |
| `pnpm check` | Local static baseline: formatting plus library types and lint; no tests, app builds or browsers |
| `pnpm test:unit [test/file]` | Library source tests, optionally filtered by file, without building the package |
| `pnpm test:browser` | The workbench story tests and browser suite, then the consumer browser suite, against existing production builds; run `pnpm check:projects` first when builds are stale |
| `pnpm check:library` | All library unit tests, types and lint |
| `pnpm check:workbench` | Build the library, then mock adapter check, then workbench lint/types/tests and Storybook build |
| `pnpm check:consumer` | Build the library, then consumer lint, public types, SSR, adapter and main-entry import tests and Vite build |
| `pnpm check:site` | Build the library, then the site's Astro and TypeScript checks and static build, which also validates internal links |
| `pnpm check:example` | Build the library, then backend example lint, types and Vite build; no live checks |
| `pnpm check:projects` | Build the shared library once, then run all project checks, including the mock adapter's, and app builds sequentially; no browsers |
| `pnpm check:full` | Full workspace gate, including all project checks/builds, the workbench story tests and both app browser suites; used by CI |
| `pnpm check:package` | Build and pack the library as `/tmp/thread-spool.tgz`, then run publint and attw's ESM-only profile |

Project-level commands remain available for focused work, for example:

```bash
pnpm --filter @icouldbreathe/thread-spool test:watch
pnpm --filter @thread-spool/consumer typecheck
pnpm --filter @thread-spool/workbench lint
pnpm --filter @thread-spool/consumer lint
```

The root groups development, formatting, tests and checks. Each project owns its
lint/type/test commands; ESLint and its shared configuration stay at the root.
Project scripts follow `dev`, `build`, `lint`, `typecheck`, `test` and `check`.
`test` runs the default non-browser suite; suffixes select focused tests, watch
mode or opt-in browser/live runs. Library `check` uses Vitest's minimal reporter.
`check:full` runs `format:check`, `check:projects`, then `test:browser`, reusing
the production builds. Project checks run sequentially to limit memory use.

## Verification during development

Choose verification for the change rather than running every gate after every edit.
The default `pnpm check` is a static baseline for the library; it does not certify
app types, behavior, browser rendering or package installation. Run the relevant
focused tests alongside it. App work uses that app's commands instead.

| Change | Local verification |
| --- | --- |
| Documentation | Check changed links and commands; no behavioral suite |
| Mechanical move/rename | Search old references; check affected imports/types and build configuration |
| Library behavior | Relevant test files or watch mode, then library types/lint |
| Component appearance or browser interaction | Relevant source tests/story; run the affected browser case when rendering is material |
| Thread-line or thread-grid geometry | Relevant source test, then the `thread-lines.spec.ts` browser cases |
| Mock adapter | `pnpm --filter @thread-spool/mock-adapter test`, after `pnpm build` |
| Workbench fixture | `pnpm --filter @thread-spool/workbench test` |
| Story or its play function | `pnpm --filter @thread-spool/workbench test:stories`, which runs every story in Chromium with one worker and takes a story file to run only that |
| Storybook controls or harness lifecycle | Workbench types/build, then the affected workbench browser test |
| Public exports, declarations, SSR or delivery | `pnpm check:consumer`; use `pnpm check:package` and archive verification for packaging/dependency changes |
| Backend example | Its focused checks; live checks remain opt-in |
| User documentation pages | `pnpm check:site` (type checks and builds the site) |

Examples:

```bash
pnpm test:unit test/reply-collections.test.jsx
pnpm --filter @icouldbreathe/thread-spool test:watch test/reply-collections.test.jsx
pnpm exec prettier --check path/to/changed.ts
pnpm exec eslint path/to/changed.ts
# Browser checks require a current production build of the affected app.
pnpm --filter @thread-spool/workbench test:stories src/connected/CommentCard.stories.tsx
pnpm --filter @thread-spool/consumer test:browser --grep "failed reads"
pnpm --filter @thread-spool/consumer test:browser --grep "every branch meets its anchor"
```

Reuse passing results while their inputs remain unchanged. After a failure, fix
and rerun its focused check; expand only if the change affects more behavior or
reveals a coverage gap. Do not repeat full gates just to make a commit. Report
which checks ran, and do not describe a focused pass as the full suite passing.

Formatting and library/app lint use content-based caches under `node_modules/.tmp/`
to avoid parsing unchanged files repeatedly. Prettier has no plugins configured;
if plugins are added or upgraded, clear its cache before checking.

Both apps keep independent incremental TypeScript caches per configuration under
`node_modules/.tmp/`. Subsequent type checks can reuse those caches; strict checks
remain enabled. Fresh npm archive installations start with fresh caches. Prefer
watch mode for repeated unit-test edits. Run heavy local checks sequentially;
when memory is constrained, Vitest accepts `--maxWorkers=1` for the selected run.

## Package verification

CI runs the full workspace and package gates. To reproduce them locally, install
Chromium once, then run:

```bash
pnpm --filter @thread-spool/consumer exec playwright install chromium
pnpm check:full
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
