# Thread Spool

Thread Spool is a React library for threaded comment discussions, independent of
specific backends, authentication providers, and application frameworks. Hosts
provide a typed `ThreadSpoolAdapter` and session details; the library handles
comment presentation, replies, pagination, and client state.

Thread Spool is in pre-release development. Public APIs may change before 1.0.

For installation, usage examples, SSR, and draft persistence, see the
[library README](packages/thread-spool/README.md).

## Repository layout

| Directory                                          | Purpose                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------ |
| [`packages/thread-spool/`](packages/thread-spool/) | The published `@icouldbreathe/thread-spool` library and its source tests |
| [`apps/consumer/`](apps/consumer/)                 | Private development gallery and public integration tests                 |
| [`docs/`](docs/)                                   | Maintained architecture and decisions                                    |

The workspace root and consumer app are private. Publish only from
`packages/thread-spool/`. The consumer uses the library's built public exports
and stylesheet.

## Development

Use Node.js 24.15+ within the 24.x release line and the pinned pnpm version.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

`pnpm dev` builds the library, then runs its watcher and the consumer server. Library TypeScript and CSS changes refresh the consumer automatically.

Run `pnpm check` for workspace checks and `pnpm check:package` for package archive
validation. See [DEVELOPMENT.md](DEVELOPMENT.md) for setup, browser installation,
focused commands, and the independent archive checks.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the contribution workflow and
[the documentation index](docs/README.md) for architecture and current plans.
Coding agents should also follow [AGENTS.md](AGENTS.md).
