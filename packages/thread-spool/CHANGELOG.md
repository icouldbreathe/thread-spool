# Changelog

All notable changes to `@icouldbreathe/thread-spool` are recorded here. The API
may still change before 1.0. Each version lists its breaking changes.

## 0.1.0

First public release.

### Discussions

- Threaded comments with numbered roots, bounded reply previews and explicit
  nested expansion.
- Configurable sort orders and a pager that fits its container, with a card
  skeleton on first load and a shared retry for load failures.
- Guests and signed-in accounts, with the sign-in provider's profile shown
  beside the handle and generated avatars when no picture is supplied.
- Write, reply, edit and delete, with deletion confirmed, one form open per
  comment, and unfinished input kept in memory through Escape and failed
  submits. Submit with Ctrl+Enter.
- Per-discussion viewer permissions, optional limits on editing and deleting
  one's own comments, and a `locked` prop that closes a discussion to new
  comments.
- Long comments collapse behind a "Show more" button; pictures in comment text
  fit their column.

### Integration

- Backend-independent: implement the typed `ThreadSpoolAdapter` (`getRoots`,
  `getReplies`, `create`, `update`, `delete`, `getViewer`) and wrap your page in
  `ThreadSpoolProvider`. The library ships no backend and needs no React Query
  setup from the host.
- Server rendering: the server draws the comment form and a loading skeleton.
  Comments load in the browser.
- Components and hooks carry `"use client"`, so React Server Components frameworks
  such as the Next.js App Router can import them. Server code can call the error
  helpers.
- Optional `@icouldbreathe/thread-spool/schema` entry with Zod validators, the
  draft schemas and `validateThreadSpoolAdapter`, for checking an adapter or
  validating on a server. The main entry does not load Zod.

### Styling and accessibility

- One stylesheet, imported explicitly: `@icouldbreathe/thread-spool/style.css`.
  Colours come from `--thread-spool-*` custom properties; the default palette
  follows `color-scheme` (light and dark).
- Keyboard access, and labels for screen readers. Focus is kept through loads and
  retries, new comments are announced and brought into view, and forced-colours and
  reduced-motion preferences are respected.
- Layouts fit narrow containers. Right-to-left pages are not supported.

### Package

- ESM only, with bundled type declarations. Requires React and React DOM 19.2
  or later. SSR is tested on Node 22.0.0 and later.
