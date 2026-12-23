# Development guide

This guide covers setup, commands and checks. To learn how the library works, read the
[architecture overview](docs/development/ARCHITECTURE.md).

## Prerequisites

You need Node.js 24.15.0 or a later 24.x release, and the pnpm version that
[package.json](package.json) pins.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

`pnpm dev` starts Storybook at [127.0.0.1:5173](http://127.0.0.1:5173). It runs the
library from source.

Story tests and browser tests need Chromium:

```bash
pnpm --filter @thread-spool/consumer exec playwright install chromium
```

CI runs them in Playwright's container. It runs the consumer's browser tests in Chromium,
Firefox and WebKit, and everything else in Chromium only. When you update Playwright,
also update the image version in the [CI workflow](.github/workflows/check.yml).

## Workspace and commands

The [architecture overview](docs/development/ARCHITECTURE.md#projects) describes each
project. To run the other apps, use `pnpm dev:consumer`, `pnpm dev:site` or `pnpm
dev:supabase`. These use the built library, and rebuild it when the source changes.

| Command | Checks |
| --- | --- |
| `pnpm lint` | Every project's lint |
| `pnpm typecheck` | Every project's types |
| `pnpm test` | Every project's tests, without the browser suites |
| `pnpm build:all` | That the library and every app build |
| `pnpm check` | Formatting, and the library's types and lint. Runs no tests |
| `pnpm test:unit [test/file]` | The library's unit tests |
| `pnpm check:<project>` | One project: `library`, `workbench` (with the mock adapter), `consumer`, `site` or `example` |
| `pnpm test:browser` | The story tests and both browser suites in Chromium, against existing builds |
| `pnpm check:full` | Formatting, lint, types, tests, builds and the browser suites |
| `pnpm check:package` | The packed archive |

The commands for every project go on after a failure, so you see every project's result.

On every pull request, CI runs the same checks as `check:full` and `check:package`, split
into four jobs: `Lint`, `Test`, `Browser tests` and `Package`. [Package
delivery](docs/development/reference/package-delivery.md#verification) explains what
they prove.

`pnpm format` does not format Markdown.

## Verification during development

Leave the full gates to CI, and run the checks that fit your change:

| Change | Check |
| --- | --- |
| Documentation | The links and commands that you changed |
| Library behavior | The related unit tests, then `pnpm check` |
| Component appearance or interaction | The related unit tests and story. If the browser's rendering matters, also run its browser test |
| Thread lines or grid | The related unit tests, then the `thread-lines` browser tests |
| Exports, types, server rendering or dependencies | `pnpm check:consumer`, and `pnpm check:package` for packaging |
| Storybook controls or panels | `pnpm check:workbench`, then the related workbench browser test |
| Another project | Its `check:<project>` command |

The library's unit tests are in `packages/thread-spool/test/`. Put a new one in:

- `behavior/` for what a reader or host sees. These use only the public API, and their
  names state the rules.
- `rules/` for logic with many cases, such as which page numbers to show.
- `internals/` for what the public API cannot show, such as which cached data a write
  refreshes.

Browser tests use the production build of their app, so run that app's `check` command
first. To run part of a suite:

```bash
pnpm test:unit test/behavior/replies.test.tsx
pnpm --filter @thread-spool/workbench test:stories src/connected/CommentCard.stories.tsx
pnpm --filter @thread-spool/consumer test:browser thread-lines
```

To run the consumer's browser tests in another browser, install it and name it:

```bash
pnpm --filter @thread-spool/consumer exec playwright install firefox
pnpm --filter @thread-spool/consumer exec playwright test --project=firefox
```

The other names are `chromium` and `webkit`. Playwright's WebKit needs system libraries that
some Linux distributions do not have. If it cannot start, leave it to CI.

## Find the right document

| Task | Document |
| --- | --- |
| Find where to make a change | [Architecture overview](docs/development/ARCHITECTURE.md) |
| Add a config option, comment field or adapter operation, or change a component | [Common library changes](docs/development/guides/common-changes.md) |
| Change internal CSS | [Styling guide](docs/development/guides/styling-guide.md) |
| Write or review a code comment | [Code comments](docs/development/guides/code-comments.md) |
| Change comment data, permissions, pagination or writes | [Comment model](docs/development/reference/comment-model.md) |
| Change the adapter, provider, session or errors | [Host integration](docs/development/reference/integration.md) |
| Change server rendering, forms, focus or how long state lives | [Rendering](docs/development/reference/rendering.md) |
| Change public styles, layout or thread lines | [Styling reference](docs/development/reference/styling.md) |
| Change exports, dependencies or build output | [Package delivery](docs/development/reference/package-delivery.md) |
| Change the user documentation | [Pages of the docs site](apps/site/src/content/docs/) |
| Learn the reason for a choice | [Decisions](docs/development/decisions/README.md) |
