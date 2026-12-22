---
title: Architecture overview
type: architecture
---

# Architecture overview

Thread Spool is a React library that draws a threaded comment discussion. It stores
nothing. The app that uses it, the **host**, passes in an **adapter**: an object with
six methods that read and write comments in the host's backend. The library calls those
methods, caches the results, and draws the threads, forms and pager.

This page explains how the parts work together and where to make a change. For setup and
commands, see [DEVELOPMENT.md](../../DEVELOPMENT.md). For the terms used here and in the
code, see [GLOSSARY.md](../../GLOSSARY.md).

## Projects

Only the library is published. The other projects exist to develop, test and explain it:

| Project | Use it to |
| --- | --- |
| [packages/thread-spool/](../../packages/thread-spool/) | Change the library and run its unit tests |
| [apps/workbench/](../../apps/workbench/README.md) | See a change as you make it. Storybook runs the library from source |
| [apps/consumer/](../../apps/consumer/README.md) | Test the built package in a browser, as a host would use it |
| [packages/mock-adapter/](../../packages/mock-adapter/README.md) | Supply an in-memory backend to the workbench, the docs site demo and the library's behavior tests |
| [examples/supabase/](../../examples/supabase/README.md) | See a real adapter with a real database |
| [apps/site/](../../apps/site/) | Edit the user documentation |

The library has two entry points in `packages/thread-spool/src/`:

- `index.ts` exports the components, hooks and types that a host uses.
- `schema.ts` exports the Zod schemas, the adapter validator and the permission rule. A
  server can import it.

[Package delivery](reference/package-delivery.md) explains how they are built and
published.

## Layers

| Layer | Holds | Can import | Must not use |
| --- | --- | --- | --- |
| `core/` | Types, schemas, defaults and rules. A server can run it | No other layer | React, React Query, browser globals |
| `react/client/` | Data loading, writes and the contexts behind them | `core/` | |
| `react/ui/` | Components, forms and styles | `react/client/`, `core/` | React Query. Use a client hook instead |
| `transport/` | An optional helper that turns HTTP failures into library errors | `core/` | React |

[eslint.config.js](../../eslint.config.js) rejects imports that break these rules. If
you need one, the code probably belongs in another layer.
[ADR-0014](decisions/0014-host-integration-and-layering.md#decision) records the
reasons.

## Where to make a change

Paths are relative to `packages/thread-spool/src/`. The [reference pages](reference/)
name the tests for each subject.

| To change | Start in |
| --- | --- |
| Comment fields and validation | [core/models/](../../packages/thread-spool/src/core/models/) |
| Who can edit, delete or reply | [core/policy.ts](../../packages/thread-spool/src/core/policy.ts) |
| The adapter contract | [core/adapter.ts](../../packages/thread-spool/src/core/adapter.ts) |
| A config option | [core/config.ts](../../packages/thread-spool/src/core/config.ts) |
| Loading, caching and retries | [react/client/](../../packages/thread-spool/src/react/client/) |
| What happens after a write | [react/ui/discussion/](../../packages/thread-spool/src/react/ui/discussion/) and the client's mutation hooks |
| A comment's header, body or footer | [react/ui/comments/card/](../../packages/thread-spool/src/react/ui/comments/card/) |
| Replies and thread lines | [react/ui/comments/thread/](../../packages/thread-spool/src/react/ui/comments/thread/) |
| Forms | [react/ui/forms/](../../packages/thread-spool/src/react/ui/forms/) |
| Sort menu and pager | [react/ui/navigation/](../../packages/thread-spool/src/react/ui/navigation/) |
| The session row and sign-in button | [react/ui/session/](../../packages/thread-spool/src/react/ui/session/) |
| Error wording | [react/ui/feedback/errorMessages.ts](../../packages/thread-spool/src/react/ui/feedback/errorMessages.ts) |
| Colours, sizes and spacing | [react/ui/styles/theme.css](../../packages/thread-spool/src/react/ui/styles/theme.css) |

[Common library changes](guides/common-changes.md) gives the steps for a config option,
a comment field, the adapter contract and a component.

## Component tree

```text
ThreadSpoolProvider          config, adapter, session and query client
└─ ThreadSpool               the props of one discussion
   └─ Discussion             page, sort order and new-comment highlight
      ├─ Composer            session row and root comment form
      └─ CommentFeed         pager and the top-level comments (roots)
         └─ ThreadNode       one comment and everything below it
            ├─ CommentCard   header, body, footer and any open form
            └─ Replies       reply rows, each another ThreadNode
```

If `ThreadSpool` gets an `adapter` prop, it creates its own provider. Otherwise it uses
the one around it.

React Query holds what comes from the adapter, and all other state lives in the
components in this tree. `Discussion` has the discussion ID as its React key, so a new
ID resets everything below it but keeps the cached comments. See
[rendering](reference/rendering.md) for how long state lives, and what happens to a
write in progress.

## How comments load

1. The server renders a skeleton. Loading starts in the browser.
2. `CommentFeed` calls `useRootComments`, which calls the adapter's `getRoots` for one
   page of roots. React Query caches the page under a key from
   [queries.ts](../../packages/thread-spool/src/react/client/queries.ts).
3. Each root becomes a `ThreadNode`. Its preview (the first few replies) is already in
   the page.
4. When the reader presses "Load more replies", `useReplies` calls `getReplies` for the
   next slice (batch) of that comment's replies.
5. Separately, `useViewer` calls `getViewer` for the viewer: who is looking and what
   they can do. Each card passes the viewer and its comment to
   [policy.ts](../../packages/thread-spool/src/core/policy.ts), which decides on Edit,
   Delete and Reply.

## How a comment is posted

1. `useCreateForm` validates the input and builds a draft. The root comment form and the
   reply form share this hook.
2. `useSubmitComment` calls the adapter's `create`.
3. On success, it invalidates every cached comment read of the discussion and waits for
   the refetch.
4. The form then clears, and `Discussion` highlights the new comment. A new root takes
   the reader to page 1, newest first.

Edits and deletes follow the same path through `useCommentMutations`.

## Invariants

These rules hold everywhere. Many of them describe something that is absent on purpose.
An absence is hard to see in the code.

- **The library stores nothing.** It never uses browser storage, and there is no global
  store. Reloading the page discards unfinished input.
- **The library never calls a backend itself.** It reads and writes comments only
  through the adapter.
- **Nothing in the library names one backend, framework or auth provider.** Such code
  belongs in an adapter or an example.
- **Client checks are not security.** The library hides buttons that the viewer cannot
  use, but anyone can call the backend directly. The backend must check every request.
- **The library does not sanitize HTML.** It injects the rendered comment body without
  changes, so the backend must sanitize the HTML.
- **The UI never shows a comment before the backend has saved it.** There are no
  optimistic updates.
- **The main entry never loads Zod.** In code that the UI loads, import models as types.
  If the entry imports Zod, the consumer's `test:entry` check fails.
- **Form views need no provider.** `ReplyForm` calls a hook and passes the result to
  `ReplyFormView`. The view takes only props, so stories and tests can render it alone.
- **The library imports no other project in this repository.** The consumer uses only
  the public package, because CI also runs it outside the workspace.

[Integration](reference/integration.md) describes what the host and its backend are
responsible for.
