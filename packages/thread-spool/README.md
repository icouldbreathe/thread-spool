<p align="center">
  <picture>
    <source
      media="(prefers-color-scheme: dark)"
      srcset="https://raw.githubusercontent.com/icouldbreathe/thread-spool/main/docs/assets/discussion-dark.png"
    />
    <img
      src="https://raw.githubusercontent.com/icouldbreathe/thread-spool/main/docs/assets/discussion-light.png"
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
- Keyboard and screen reader support
- TypeScript types, and Zod schemas to validate data on your server

> [!NOTE]
> Thread Spool is in pre-release development. Public APIs can change before 1.0.

## Install

```bash
pnpm add @icouldbreathe/thread-spool react react-dom
```

You need React 19.2 or later. The package is ES modules only.

## Render a discussion

```tsx
import "@icouldbreathe/thread-spool/style.css";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { adapter } from "./myAdapter";

export function Comments() {
  return (
    <ThreadSpoolProvider adapter={adapter} config={{ allowAnonymous: true }}>
      <ThreadSpool discussionId="my-first-post" />
    </ThreadSpoolProvider>
  );
}
```

- `discussionId` is any string that names the page or post.
- `allowAnonymous` lets visitors post under a name that they type. For signed-in people,
  pass a `session` to the provider.
- Create the adapter once, outside your components. If a provider receives a different
  adapter later, it throws.

[Getting
started](https://github.com/icouldbreathe/thread-spool/blob/main/apps/site/src/content/docs/introduction/getting-started.mdx)
has an in-memory adapter that you can copy. For a real backend, see [Writing an
adapter](https://github.com/icouldbreathe/thread-spool/blob/main/apps/site/src/content/docs/guides/writing-an-adapter.md),
or copy from the [Supabase
example](https://github.com/icouldbreathe/thread-spool/tree/main/examples/supabase).

## Change the style

The default palette follows `color-scheme`. To change a colour, set a property on the
discussion root:

```css
.thread-spool-root {
  --thread-spool-accent: light-dark(#8250df, #c4a7ff);
}
```

See the [CSS
properties](https://github.com/icouldbreathe/thread-spool/blob/main/apps/site/src/content/docs/reference/css-properties.md)
and the [example
palettes](https://github.com/icouldbreathe/thread-spool/blob/main/apps/site/src/content/docs/styling/palettes.md).

## Render on a server

The library is safe to render on a server. The server draws a loading skeleton, and the
comments load in the browser. You cannot prefetch comments. See [Server
rendering](https://github.com/icouldbreathe/thread-spool/blob/main/apps/site/src/content/docs/guides/server-rendering.md).

## Learn more

- [User
  documentation](https://github.com/icouldbreathe/thread-spool/tree/main/apps/site/src/content/docs)
- [Changelog](https://github.com/icouldbreathe/thread-spool/blob/main/packages/thread-spool/CHANGELOG.md)
- [Contribute](https://github.com/icouldbreathe/thread-spool/blob/main/CONTRIBUTING.md)

## Get help

Ask a question in
[Discussions](https://github.com/icouldbreathe/thread-spool/discussions), or report a
bug in [Issues](https://github.com/icouldbreathe/thread-spool/issues).

## License

[MIT](https://github.com/icouldbreathe/thread-spool/blob/main/packages/thread-spool/LICENSE)
