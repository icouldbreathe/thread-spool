<p align="center">
  <picture>
    <source
      media="(prefers-color-scheme: dark)"
      srcset="docs/assets/discussion-dark.png"
    />
    <img
      src="docs/assets/discussion-light.png"
      width="880"
      alt="Thread Spool: a comment form above a comment with two threaded replies"
    />
  </picture>
</p>

<p align="center">
  A frontend for threaded comments in React. It runs on top of your own database or API.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/@icouldbreathe/thread-spool"
    ><img
      src="https://img.shields.io/npm/v/@icouldbreathe/thread-spool?style=flat-square&amp;labelColor=17304f&amp;color=2f7fe0"
      alt="npm version"
  /></a>
  <a href="https://github.com/icouldbreathe/thread-spool/actions/workflows/check.yml"
    ><img
      src="https://img.shields.io/github/actions/workflow/status/icouldbreathe/thread-spool/check.yml?branch=main&amp;style=flat-square&amp;labelColor=17304f&amp;label=CI"
      alt="CI status"
  /></a>
  <a href="https://react.dev"
    ><img
      src="https://img.shields.io/npm/dependency-version/@icouldbreathe/thread-spool/peer/react?style=flat-square&amp;labelColor=17304f&amp;color=2f7fe0&amp;label=react"
      alt="Supported React version"
  /></a>
  <a href="https://github.com/icouldbreathe/thread-spool/blob/main/LICENSE"
    ><img
      src="https://img.shields.io/badge/license-MIT-2f7fe0?style=flat-square&amp;labelColor=17304f"
      alt="MIT license"
  /></a>
</p>

## Why use Thread Spool

Thread Spool is a ready-made comment section for React apps. Unlike a hosted comment
service, it has no server and stores nothing: your comments, accounts and rules stay in
your own backend, on any stack. You connect it with an adapter, an object with six
methods that read and write comments.

## Features

- Threaded replies, sort orders and numbered pages
- Guests, signed-in accounts, or both
- Editing and deleting, with optional time limits and moderators
- Styles for Markdown that your backend renders as HTML
- Light and dark palettes, and CSS properties to change them
- Keyboard support and screen reader labels
- TypeScript types, and Zod schemas to validate data on your server

> [!NOTE]
> Before 1.0, a minor version can change public APIs. The
> [changelog](packages/thread-spool/CHANGELOG.md) lists breaking changes.

## Get started

- **To use the library,** see the [library README](packages/thread-spool/README.md) and
  the [user documentation](https://threadspool.davidcio.me/).
- **To see a complete integration,** run the [Supabase
  example](examples/supabase/README.md).
- **To see how it is built,** read the [architecture
  overview](docs/development/ARCHITECTURE.md) and the [design
  decisions](docs/development/decisions/README.md).
- **To work on the library,** start with the [development guide](DEVELOPMENT.md).

## Repository layout

| Directory | Contents |
| --- | --- |
| [packages/thread-spool/](packages/thread-spool/) | The library, published as `@icouldbreathe/thread-spool` |
| [packages/mock-adapter/](packages/mock-adapter/) | An in-memory backend for development and demos |
| [apps/workbench/](apps/workbench/) | Storybook for library development |
| [apps/consumer/](apps/consumer/) | Tests of the built package |
| [apps/site/](apps/site/) | The user documentation site |
| [examples/supabase/](examples/supabase/) | An example app with a Supabase database |

## Contribute

[CONTRIBUTING.md](CONTRIBUTING.md) explains how to propose and deliver a change. Coding
agents must also follow [AGENTS.md](AGENTS.md).

## Use of AI

Thread Spool is developed with the assistance of AI coding agents. A maintainer reviews, owns the code and makes design decisions. Contributors are welcome to use AI tools, as long as they understand and have tested what they submit.

## Get help

Ask a question in
[Discussions](https://github.com/icouldbreathe/thread-spool/discussions), or report a
bug in [Issues](https://github.com/icouldbreathe/thread-spool/issues).

## License

[MIT](LICENSE)
