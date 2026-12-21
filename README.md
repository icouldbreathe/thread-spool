# Thread Spool

Thread Spool is a React library for threaded comment discussions, independent of
specific backends, authentication providers, and application frameworks. Hosts
provide a typed `ThreadSpoolAdapter` and session details; the library handles
comment presentation, replies, pagination, and client state.

Thread Spool is in pre-release development. Public APIs may change before 1.0.

For installation and usage, see the [library README](packages/thread-spool/README.md).

## Repository layout

| Directory                                          | Purpose                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------ |
| [`packages/thread-spool/`](packages/thread-spool/) | The published `@icouldbreathe/thread-spool` library and its source tests |
| [`examples/supabase/`](examples/supabase/README.md) | Private runnable Supabase integration and database test |
| [`apps/workbench/`](apps/workbench/) | Private Storybook for source component stories and discussion development |
| [`apps/consumer/`](apps/consumer/) | Minimal built-package consumer and public integration tests |
| [`apps/site/`](apps/site/) | Starlight site with the user documentation |
| [`docs/`](docs/)                                   | Development documentation                                                |

The workspace root, apps and examples are private. Publish only from
`packages/thread-spool/`. The consumer uses the library's built public exports
and stylesheet.

## Development

See the [development guide](DEVELOPMENT.md) for prerequisites,
setup, verified commands, browser installation and task-based navigation.
The [user documentation](apps/site/) is an Astro Starlight site; run it with `pnpm dev:site`.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the contribution workflow and
[the documentation index](docs/README.md) for user and development documentation.
Coding agents should also follow [AGENTS.md](AGENTS.md).
