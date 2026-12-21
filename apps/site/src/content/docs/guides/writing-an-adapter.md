---
title: Writing an adapter
description: The six methods that connect Thread Spool to your backend.
---

Thread Spool draws and manages a discussion, but it stores nothing. Your backend
does, and an adapter is the object that connects the two: six methods the library
calls to read and write comments. This guide walks through them. The
[host integration reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/integration.md) has the
exact contract, and the [Supabase example's adapter](https://github.com/icouldbreathe/thread-spool/blob/main/examples/supabase/src/adapter.ts)
is a complete one to copy from.

```ts
import type { ThreadSpoolAdapter } from "@icouldbreathe/thread-spool";

export const adapter: ThreadSpoolAdapter = {
  getRoots: async ({ discussionId, sortBy, page, limit, previewLimit, signal }) => {
    /* … */
  },
  getReplies: async ({ discussionId, parentId, continuation, limit, signal }) => {
    /* … */
  },
  create: async ({ discussionId, draft, signal }) => {
    /* … */
  },
  update: async ({ discussionId, commentId, draft, signal }) => {
    /* … */
  },
  delete: async ({ discussionId, commentId, signal }) => {
    /* … */
  },
  getViewer: async ({ discussionId, signal }) => {
    /* … */
  },
};
```

Create the adapter once and keep it stable, for example in a module or a lazy
`useState(() => createAdapter())`. A provider keeps the adapter it first received,
so a new object for the same backend is an error. To change backend, remount the
provider with a new React `key`.

## The six methods

| Method       | Called to                                   | Resolves with                                          |
| ------------ | ------------------------------------------- | ------------------------------------------------------ |
| `getRoots`   | Show one page of top-level comments         | `RootPage`: `items`, `hasNextPage`, optional `totalRootCount` |
| `getReplies` | Load or extend one comment's replies        | `ReplySlice`: `items` and a `continuation` (`null` when complete) |
| `create`     | Post a comment or a reply                   | `{ comment }`, the comment as saved                    |
| `update`     | Save an edited comment                      | `{ comment }`, the comment as saved                    |
| `delete`     | Remove a comment                            | nothing                                                |
| `getViewer`  | Learn who is looking and what they may do   | `Viewer`: an account `id` and `permissions`            |

Every method receives an optional `signal`. Pass it to your `fetch` or database
call so a request the page no longer needs is cancelled.

### Reading comments

`getRoots` receives `sortBy`, a one-based `page`, a `limit` of roots and a
`previewLimit` of direct replies to include with each root. The library never sorts
or counts for itself. Support `"newest"` and its exact reverse `"oldest"`, break ties
the same way every time so a comment keeps its place, and reject any other `sortBy`
you do not implement.

Each item is a node:

```ts
{ kind: "comment", view: { comment, directReplyCount }, replies: null }
```

`replies: null` means the replies have not been read, and the library asks for them
with `getReplies` when a reader opens them. Include up to `previewLimit` replies as
`{ items, continuation }` to show them straight away. A comment that was removed but
still has replies can be sent as `kind: "tombstone"`, which keeps its place in the
thread and nothing else.

`getReplies` returns a parent's replies oldest first. Leave `continuation` out on the
first read. Your response's `continuation` is an opaque string, such as an offset,
that the library hands back to get the next slice; `null` says there are no more.

A comment looks like this:

```ts
{
  id: "c1",
  parentId: null, // the parent's id for a reply
  author: { kind: "guest", displayName: "Mira" },
  body: { source: { value: "Hello", mimeType: "text/plain" } },
  timestamps: { createdAt: "2026-01-02T10:00:00Z" },
}
```

An author is `{ kind: "guest", displayName }` or `{ kind: "authenticated", id, displayName }`,
and may carry an `avatarUrl`. `body.source` is what the writer typed. Add
`body.rendered`, safe HTML you produced yourself, if you want formatting; without it
the source is shown as plain text. The
[comment model reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/comment-model.md) covers
profiles, tags and the discussion owner.

### Writing comments

`create` receives a `draft` with `parentId` (`null` for a root), `body.source` and,
for a guest, `guestName`. `update` receives a draft with only the new `body`. Both
come from the browser, so check everything on your server: that the comment belongs
to the `discussionId`, that the viewer may do this, and your own limits on length and
spam. The library's checks are only for the reader's convenience.

Resolve once the write is saved, with the comment taken from the write's own response
rather than a second read that could fail after the comment is saved. The discussion
refetches afterwards and what it reads wins over the comment you return.

If your backend does not allow editing or deleting, still implement the methods: make
them throw `ThreadSpoolError("forbidden")` and report `canEditOwn` and the other
permissions as `false` in `getViewer`, so the buttons are not offered.

### The viewer

`getViewer` answers who is looking at this discussion and what they may do:

```ts
{
  id: null, // the account id your comments carry; null when signed out
  permissions: {
    canComment: true,
    canReply: true,
    canEditOwn: false,
    canEditAny: false,
    canDeleteOwn: false,
    canDeleteAny: false,
  },
  limits: { editOwnWithinSeconds: 900 }, // optional
}
```

The interface only offers what the viewer may do. Your backend still has to enforce
it, since anyone can call it without the interface. The discussion id is passed
because a person may moderate one discussion and not another.

## The session

The session is separate from the adapter. It tells the interface who is signed in,
so it can show their name and a sign-in button. What they may do is the viewer's job.

```tsx
<ThreadSpoolProvider
  adapter={adapter}
  session={{
    sessionKey: user?.id ?? null,
    user: user ? { displayName: user.name, avatarUrl: user.avatar } : null,
    onSignIn: () => signIn(),
    onSignOut: () => signOut(),
  }}
>
  <ThreadSpool discussionId="my-page" />
</ThreadSpoolProvider>
```

Change `sessionKey` whenever the person signs in, signs out or their permissions
change, and the library fetches the viewer again. Reuse the session object while its
values are unchanged, for example with `useMemo`. Leave `session` out for a
signed-out reader; set `config={{ allowAnonymous: true }}` to let guests post under
a name. Signing in itself, whether OAuth or a one-time code, is entirely yours.

## Errors

Throw a `ThreadSpoolError` with one of the shared codes, so the interface can word the
problem for the reader:

| Code                   | Meaning                                    |
| ---------------------- | ------------------------------------------ |
| `unauthenticated`      | Sign-in is required.                       |
| `forbidden`            | The viewer lacks permission.               |
| `invalid-input`        | The submitted input was rejected.          |
| `not-found`            | The comment or discussion was not found.   |
| `rate-limited`         | Too many requests were made.               |
| `unavailable`          | A connection or service failure.           |
| `invalid-continuation` | A reply position can no longer be used.    |

```ts
import { ThreadSpoolError } from "@icouldbreathe/thread-spool";

throw new ThreadSpoolError("invalid-input", {
  userMessage: "Comments cannot exceed 500 characters.",
  cause: backendError,
});
```

`userMessage` is optional text that is safe to show; without it the library uses its
own wording for the code. Any other error shows a generic message, and the original
is logged to the console. Failed reads of kind `unavailable` are retried twice;
writes are never retried.

`normalizeThreadSpoolError` maps a failure from an HTTP call for you, with the status
if you have one: 400 and 422 become `invalid-input`, 401 `unauthenticated`, 403
`forbidden`, 404 `not-found`, 429 `rate-limited` and 5xx `unavailable`. A
`ThreadSpoolError` passes through unchanged.

```ts
import { normalizeThreadSpoolError } from "@icouldbreathe/thread-spool";

const response = await fetch(url, { signal });
if (!response.ok) throw normalizeThreadSpoolError(new Error(`HTTP ${response.status}`), { status: response.status });
```

## Checking your results

The library takes what an adapter returns as typed. A comment it cannot draw is
replaced by a "This comment couldn’t be displayed" box in its row, and the rest of
the discussion keeps working, but the cause is only logged to the console. While you
build an adapter, wrap it with the optional validator from
`@icouldbreathe/thread-spool/schema` to catch a malformed response early:

```ts
import { validateThreadSpoolAdapter } from "@icouldbreathe/thread-spool/schema";

const backend = createBackendAdapter();
export const adapter = import.meta.env.DEV ? validateThreadSpoolAdapter(backend) : backend;
```

Wrapping only in development keeps the [Zod](https://zod.dev) validation library out
of your production bundle. The validator checks the results of `getRoots`,
`getReplies`, `getViewer`, `create` and `update`. A malformed read rejects with an
error naming what was wrong. A write is already saved by then, so a malformed `create`
or `update` result is logged with `console.error` and passed on unchanged, never
reported to the reader as a failed write. The same entry exports the schemas
(`rootPageSchema`, `replySliceSchema`, `commentViewSchema`, `viewerSchema`) and, for
your server, the draft schemas and `getCommentAffordances`, which applies the rule the
interface uses to show Edit, Delete and Reply.

## Next

Run the [Supabase example](https://github.com/icouldbreathe/thread-spool/blob/main/examples/supabase/README.md) to see a finished
adapter working, and read its [adapter.ts](https://github.com/icouldbreathe/thread-spool/blob/main/examples/supabase/src/adapter.ts).
For every option the discussion takes, see [Configuration](/guides/configuration/).
