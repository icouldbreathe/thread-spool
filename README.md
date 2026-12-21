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

## Why Thread Spool

Thread Spool is the comment section, and the backend is yours: a small database, an API
you already have, or something fully custom. You connect the two with an adapter, which
is six methods that read and write comments. The interface follows your backend's rules.

## Features

- Threaded replies, numbered pages and sort orders
- Guests, signed-in accounts, or both
- Editing and deleting, with time limits and moderators
- Light and dark palettes, and CSS properties to change them
- Keyboard and screen reader support

> [!NOTE]
> Thread Spool is in pre-release development. Public APIs can change before 1.0.

## Get started

- **To use the library,** see the [library README](packages/thread-spool/README.md) and
  the [user documentation](apps/site/src/content/docs/).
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

## Get help

Ask a question in
[Discussions](https://github.com/icouldbreathe/thread-spool/discussions), or report a
bug in [Issues](https://github.com/icouldbreathe/thread-spool/issues).

## License

[MIT](LICENSE)
