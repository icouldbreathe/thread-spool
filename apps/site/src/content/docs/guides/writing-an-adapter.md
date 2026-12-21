---
title: Writing an adapter
description: The six methods that connect Thread Spool to your backend.
---

:::caution[Work in progress]
This page is a work in progress.

The REST adapter example has not been run.
:::

Thread Spool draws a discussion but stores nothing. Your backend does. An adapter
connects the two. It is an object with six methods that the library calls to read and
write comments. For the ideas behind it, see [How it works](/concepts/how-it-works/)
and [Authors and permissions](/concepts/authors-and-permissions/).

To start from a working adapter, copy the
[Supabase example's adapter](https://github.com/icouldbreathe/thread-spool/blob/main/examples/supabase/src/adapter.ts),
or the in-memory adapter in [Getting started](/introduction/getting-started/). The
[host integration reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/integration.md)
has the exact contract.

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

Create the adapter once, as a module-level value or with a lazy
`useState(() => createAdapter())`. A provider keeps the first adapter it receives. It
throws if you give it a different object later, even a copy for the same backend. To
change backend, remount the provider with a new React `key`:

```tsx
<ThreadSpoolProvider key={backendId} adapter={adapter}>
  <ThreadSpool discussionId="my-page" />
</ThreadSpoolProvider>
```

The new provider starts with a fresh cache. See
[Reading and writing](/concepts/reading-and-writing/).

## The six methods

| Method       | Called to                                 | Resolves with                                                       |
| ------------ | ----------------------------------------- | ------------------------------------------------------------------- |
| `getRoots`   | Show one page of top-level comments       | `RootPage`: `items`, `hasNextPage` and an optional `totalRootCount` |
| `getReplies` | Load or extend one comment's replies      | `ReplySlice`: `items` and a `continuation` (`null` when complete)   |
| `create`     | Post a comment or a reply                 | `{ comment }`, the comment as saved                                 |
| `update`     | Save an edited comment                    | `{ comment }`, the comment as saved                                 |
| `delete`     | Remove a comment                          | nothing                                                             |
| `getViewer`  | Learn who is looking and what they may do | `Viewer`: an account `id`, `permissions` and optional `limits`      |

Every method receives an optional `signal`. Pass it to your `fetch` or database call
so a request the page no longer needs is cancelled.

### Reading comments

`getRoots` receives:

| Parameter      | Meaning                                           | Set by (default)                  |
| -------------- | ------------------------------------------------- | --------------------------------- |
| `sortBy`       | The order the reader picked                       | `sortOptions`: `newest`, `oldest` |
| `page`         | A one-based page number                           | The pager                         |
| `limit`        | How many top-level comments to return             | `commentsPerPage` (5)             |
| `previewLimit` | How many direct replies to include with each root | `replyPreviewSize` (3)            |

The library never sorts or counts for itself. Support `"newest"` and its exact reverse,
`"oldest"`. Break ties the same way every time, such as by id, so a comment keeps its
place between reads. Reject any other `sortBy` you do not implement. Do not quietly
return another order. The mock and Supabase adapters throw
`ThreadSpoolError("invalid-input")`. Add sorts of your own with `sortOptions` in the
[configuration](/reference/configuration/).

Each item is a node:

```ts
{ kind: "comment", view: { comment, directReplyCount }, replies: null }
```

`directReplyCount` is the number of direct replies, counted by your backend. It tells
the library whether a comment has replies to load. `replies: null` means they are not
read yet. The library calls `getReplies` when a reader opens them.

To show some replies straight away, fill `replies` with the first slice of that
comment's replies, up to `previewLimit` of them. The standard shape is the slice
`getReplies` would return for a first read of that comment. Give each previewed reply
`replies: null`. When `previewLimit` is `0`, send `null` everywhere.

`getReplies` returns one parent's replies, oldest first. Its response is
`{ items, continuation }`:

- On the first read, `continuation` is left out of the request.
- In the response, `continuation` is an opaque string that you choose, such as an
  offset. The library sends it back unchanged to get the next slice.
- `null` says there are no more replies. The library does not guess this from counts
  or short slices.
- A continuation belongs to one discussion, parent and order. If you cannot use one,
  for example because it expired, throw `ThreadSpoolError("invalid-continuation")`. The
  library then tries once to recover that comment's replies, by starting them again.

Send a removed comment that still has replies as a tombstone node. It keeps its place
in the thread and nothing else:

```ts
{ kind: "tombstone", view: { tombstone: { id, parentId }, directReplyCount }, replies: null }
```

Your backend chooses whether a removed comment becomes a tombstone, disappears or is
refused. A removed comment with no replies can be left out.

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

An author is `{ kind: "guest", displayName }` or
`{ kind: "authenticated", id, displayName }`, and may carry an `avatarUrl`. For a
signed-in author, `id` is your backend's stable account id. It is public, so never use
an email address.

`body.source` is what the writer typed. To format the comment, add `body.rendered`:
HTML that you have already sanitized. The library puts it on the page as it is.
Without it, the source is shown as plain text. See [Markdown](/guides/markdown/). The
[comment model reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/comment-model.md)
covers profiles, tags and the discussion owner.

### Writing comments

`create` receives a `draft` with `parentId` (`null` for a root), `body.source` and, for
a guest, `guestName`. `update` receives a draft with only the new `body`. `delete`
receives the `discussionId` and `commentId`.

All three come from the browser, so check everything on your server:

- take the author from your verified session, never from the request;
- check that the comment belongs to the `discussionId` you were given;
- check that the viewer may do this, with the same rules you report in `getViewer`;
- apply your own limits on length and spam, and decide whether guests may post.

The library's checks only decide what the interface offers. Your server can reuse two
helpers from `@icouldbreathe/thread-spool/schema` (see
[Checking your results](#checking-your-results)). `commentCreateDraftSchema` and
`commentUpdateDraftSchema` check the shape of a draft. `getCommentAffordances` applies
the rule the interface uses to show Edit, Delete and Reply.

Resolve once the write is saved. Take the comment from the write's own response, such
as an insert that returns the row. Do not read it back with a second request, which
could fail after the comment is saved. The discussion then refetches, and what it reads
wins over the comment you returned. Your comment only fills the gap until then. A new
comment has no replies, so send no reply count.

If your backend does not allow editing or deleting, still write the methods. Make them
throw `ThreadSpoolError("forbidden")`. Report the edit and delete permissions as
`false` in `getViewer`, so the interface does not offer the buttons.

### The viewer

`getViewer` answers who is looking at this discussion and what they may do:

```ts
{
  id: null, // the account id your comments carry; null when signed out
  permissions: {
    canComment: true, // start a top-level comment
    canReply: true,
    canEditOwn: false,
    canEditAny: false,
    canDeleteOwn: false,
    canDeleteAny: false,
  },
  limits: { editOwnWithinSeconds: 900 }, // optional; also deleteOwnWithinSeconds
}
```

`id` is the account id your backend puts on this person's comments. The library
compares it with each comment's author `id` to find their own comments, so both must
use the same ids. A limit applies only while its own permission is `true`.

The interface offers only what the viewer may do. Your backend must still enforce it,
because anyone can call it without the interface. The `discussionId` is passed because
a person may moderate one discussion and not another. For the rules, see
[Permissions and moderation](/guides/permissions-and-moderation/).

While the viewer loads, or if the request fails, the interface offers the comment form
and Reply and hides Edit and Delete. Your backend refuses what the person may not do.

## An example

This adapter talks to a REST API. The routes are made up, so change them to match
yours. Every request goes through one function, so each can be cancelled and a failed
request becomes a `ThreadSpoolError`. [Errors](#errors) explains
`normalizeThreadSpoolError`.

```ts title="restAdapter.ts"
import {
  normalizeThreadSpoolError,
  type Comment,
  type ReplySlice,
  type RootPage,
  type ThreadSpoolAdapter,
  type Viewer,
} from "@icouldbreathe/thread-spool";

export function createRestAdapter(baseUrl: string): ThreadSpoolAdapter {
  async function request<Result>(path: string, init: RequestInit = {}): Promise<Result> {
    let response: Response;
    try {
      response = await fetch(baseUrl + path, { credentials: "include", ...init });
    } catch (error) {
      // A cancelled request is not a failure to report.
      if (init.signal?.aborted) throw error;
      // Status 0: no response was received.
      throw normalizeThreadSpoolError(error, { status: 0 });
    }
    if (!response.ok) {
      throw normalizeThreadSpoolError(new Error(`HTTP ${response.status}`), {
        status: response.status,
      });
    }
    return (response.status === 204 ? undefined : await response.json()) as Result;
  }

  const json = (method: string, body: unknown, signal?: AbortSignal): RequestInit => ({
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  const discussion = (id: string) => `/discussions/${encodeURIComponent(id)}`;

  return {
    getRoots: ({ discussionId, sortBy, page, limit, previewLimit, signal }) =>
      request<RootPage>(
        `${discussion(discussionId)}/roots?` +
          new URLSearchParams({
            sortBy,
            page: String(page),
            limit: String(limit),
            previewLimit: String(previewLimit),
          }),
        { signal },
      ),

    getReplies: ({ discussionId, parentId, continuation, limit, signal }) => {
      const query = new URLSearchParams({ limit: String(limit) });
      if (continuation !== undefined) query.set("continuation", continuation);
      return request<ReplySlice>(
        `${discussion(discussionId)}/comments/${encodeURIComponent(parentId)}/replies?${query}`,
        { signal },
      );
    },

    create: ({ discussionId, draft, signal }) =>
      request<{ comment: Comment }>(
        `${discussion(discussionId)}/comments`,
        json("POST", draft, signal),
      ),

    update: ({ discussionId, commentId, draft, signal }) =>
      request<{ comment: Comment }>(
        `${discussion(discussionId)}/comments/${encodeURIComponent(commentId)}`,
        json("PATCH", draft, signal),
      ),

    delete: ({ discussionId, commentId, signal }) =>
      request<void>(`${discussion(discussionId)}/comments/${encodeURIComponent(commentId)}`, {
        method: "DELETE",
        signal,
      }),

    getViewer: ({ discussionId, signal }) =>
      request<Viewer>(`${discussion(discussionId)}/viewer`, { signal }),
  };
}
```

Here the server sorts, pages and counts, builds the nodes, and takes the author from
the session cookie. The adapter only passes the request along. If your API returns a
different shape, convert it in the method before resolving. The
[Supabase adapter](https://github.com/icouldbreathe/thread-spool/blob/main/examples/supabase/src/adapter.ts)
does this, mapping database rows to comments and nodes.

## The session

The session is separate from the adapter. It tells the interface who is signed in, so
it can show their name and a sign-in button. What they may do is the viewer's job.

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

The library reads the viewer through the adapter and caches it by `sessionKey`. Change
`sessionKey` when the person signs in, signs out or their permissions change. The
library then fetches the viewer again. Changing the key does not reload comments. When you pass `session`, both `sessionKey` and `user` are
required. Reuse the session object while its values are unchanged, for example with
`useMemo`. Replacing it does not remount the provider or lose typed text.

Leave `session` out for a signed-out reader. Set `config={{ allowAnonymous: true }}` to
let guests post under a name. Signing in itself, whether OAuth or a one-time code, is
entirely yours. Your adapter and `getViewer` must see the same sign-in, usually through
a cookie or a token that your `fetch` sends.

## Errors

Throw a `ThreadSpoolError` with one of the shared codes, so the interface can word the
problem for the reader:

| Code                   | Meaning                                  |
| ---------------------- | ---------------------------------------- |
| `unauthenticated`      | Sign-in is required.                     |
| `forbidden`            | The viewer lacks permission.             |
| `invalid-input`        | The submitted input was rejected.        |
| `not-found`            | The comment or discussion was not found. |
| `rate-limited`         | Too many requests were made.             |
| `unavailable`          | A connection or service failure.         |
| `invalid-continuation` | A reply position can no longer be used.  |

```ts
import { ThreadSpoolError } from "@icouldbreathe/thread-spool";

throw new ThreadSpoolError("invalid-input", {
  userMessage: "Comments cannot exceed 500 characters.",
  cause: backendError,
});
```

`userMessage` is optional text that is safe to show. Without it, the library uses its
own wording for the code. `cause` keeps the original error attached. Any other error
shows a generic message, and the original is logged to the console. The reader never
sees a raw error message.

Failed reads with code `unavailable` are retried twice. Writes are never retried,
because a failed write may already have reached your server.

`normalizeThreadSpoolError(cause, options)` turns a failure from an HTTP call into a
`ThreadSpoolError` for you. Pass the response `status` and it picks the code:

| Status | Code              |
| ------ | ----------------- |
| 400    | `invalid-input`   |
| 401    | `unauthenticated` |
| 403    | `forbidden`       |
| 404    | `not-found`       |
| 422    | `invalid-input`   |
| 429    | `rate-limited`    |
| 5xx    | `unavailable`     |
| 0      | `unavailable`     |

Use status `0` when no response arrived. A `ThreadSpoolError` passes through
unchanged. You can also pass a `code`, which wins over the status, and a
`userMessage`. When neither gives a code, an `Error` is returned as it is. The helper
never reads the failure's own message, and it does not guess that a `TypeError` means
the network is down. Pass `status: 0` as the example above does.

```ts
import { normalizeThreadSpoolError } from "@icouldbreathe/thread-spool";

throw normalizeThreadSpoolError(backendError, {
  code: "invalid-input",
  userMessage: "Comments cannot exceed 500 characters.",
});
```

## Checking your results

The library trusts the types of what an adapter returns. If it cannot draw a comment,
it shows a "This comment couldn’t be displayed" box in that row and the rest of the
discussion keeps working. The cause is only logged to the console. While you build an
adapter, wrap it with the optional validator from `@icouldbreathe/thread-spool/schema`
to catch a malformed response early:

```ts
import { validateThreadSpoolAdapter } from "@icouldbreathe/thread-spool/schema";
import { createRestAdapter } from "./restAdapter";

const backend = createRestAdapter("/api");
export const adapter = import.meta.env.DEV ? validateThreadSpoolAdapter(backend) : backend;
```

`import.meta.env.DEV` is how Vite, and so Astro, mark a development build. Use your
own bundler's equivalent. Wrapping only in development keeps the
[Zod](https://zod.dev) validation library out of your production bundle. Create the
wrapped adapter once, like any adapter.

The validator checks the results of `getRoots`, `getReplies`, `getViewer`, `create`
and `update`. For example, it checks that strings are not empty, timestamps parse,
counts are whole numbers and `hasNextPage` is present. It does not check permissions,
ordering or whether your continuations make progress.

- A malformed read rejects with an error that names the method and carries the schema
  error as its `cause`. It is not retried, and the discussion shows its usual failure.
- A write is already saved by then, so the validator logs a malformed `create` or
  `update` result with `console.error` and passes it on unchanged. The reader never
  sees a failed write.

The same entry exports the schemas (`rootPageSchema`, `replySliceSchema`,
`commentNodeSchema`, `commentViewSchema` and `viewerSchema`, among others) with
`.parse()` and `.safeParse()`. For your server it also exports `commentCreateDraftSchema`,
`commentUpdateDraftSchema` and `getCommentAffordances(comment, viewer, now?)`:

```ts
import {
  commentUpdateDraftSchema,
  getCommentAffordances,
} from "@icouldbreathe/thread-spool/schema";

const draft = commentUpdateDraftSchema.parse(await readRequestBody());
if (!getCommentAffordances(storedComment, viewerForRequester).canEdit) {
  return new Response(null, { status: 403 });
}
```

Build `viewerForRequester` from your server's own session, never from the request. The
draft schemas check shape only. You still decide length limits, whitespace-only text
and whether guests may post.

## Next

Run the [Supabase example](https://github.com/icouldbreathe/thread-spool/blob/main/examples/supabase/README.md)
to see a finished adapter working. To add sign-in, editing and moderators to it, read
[Extending the Supabase example](/guides/extending-the-supabase-example/). For every
option the discussion takes, see [Configuration](/reference/configuration/).
