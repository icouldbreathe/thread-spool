---
title: Reading and writing
description: How comments are cached, refreshed after a write and kept per discussion.
---

Thread Spool keeps what your adapter returns in a cache inside the provider. The cache decides when to ask your backend again. This page covers when that happens, what readers see after a write, and what starts over when the discussion, session or backend changes.

You never create the cache, install React Query or pass a client. Two numbers are the only settings.

## How long reads stay fresh

The cache holds every read through your adapter: each page of top-level comments, each parent's replies, and the viewer. A read stays _fresh_ for a set time. While it is fresh, showing it again doesn't call your adapter.

- `commentsStaleTimeMs` sets how long comments and replies stay fresh. The default is `30000` (30 seconds).
- `viewerCacheTimeMs` sets how long the viewer stays fresh. The default is `300000` (5 minutes).

```tsx
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { adapter } from "./adapter";

export function Comments() {
  return (
    <ThreadSpoolProvider
      adapter={adapter}
      config={{ commentsStaleTimeMs: 10_000, viewerCacheTimeMs: 60_000 }}
    >
      <ThreadSpool discussionId="hello" />
    </ThreadSpoolProvider>
  );
}
```

Nothing polls. When the time runs out, the library only marks the data stale. Stale comments stay on screen, and the next time something needs them, for example when a discussion mounts, the library reads them again. Setting `commentsStaleTimeMs` to `0` makes data stale at once. It still starts no timer.

The library doesn't read again when the browser tab regains focus. A reader who leaves a tab open for an hour sees the comments as they were until something causes a read. Regaining the connection is one such cause: stale data on screen is then read again.

Retention is separate from freshness. After nothing on the page shows a read, the cache keeps it for five minutes, so reopening a discussion within that time can reuse the data.

Permissions follow the same rule. The viewer stays cached for five minutes by default, so a reader may still see a button after losing the permission. The backend checks every write, so the button can fail, but it can't authorize anything. See [Authors and permissions](/concepts/authors-and-permissions/).

Two providers never share a cache, even for the same `discussionId` and the same backend. Discussions under one provider do share it, each under its own id.

## After a write

Your adapter handles every create, edit and delete, and the library waits for it. Nothing appears on screen before the backend confirms it. There are no optimistic rows and no automatic retries.

When your adapter's `create` or `update` returns, this happens:

1. The saved comment comes back. Your adapter returns `{ comment }`, the comment as the backend stored it. `delete` returns nothing.
2. The discussion's comments are marked stale. This covers every page and every reply collection of that discussion. The viewer and other discussions are untouched.
3. Visible reads refetch. Collections on screen read again through your adapter. Collections off screen wait until they are shown.
4. The form completes. The submitting form finishes once the refetch settles, so the change is already on screen. A top-level comment posted from another page or sort order is the exception: the form finishes first, and then page one loads with the comment.

What the refetch reads wins. The comment your adapter returned is a stand-in for the gap before the refetch lands. Wherever the refreshed lists include the comment, they replace it.

A failed refetch doesn't turn a saved write into a failed one. The comment is stored, so the form completes. The failure shows as a read problem, and the comments already loaded stay on screen.

Where a new comment appears depends on its kind:

- A new top-level comment switches the discussion to `newest` and page one, whatever the reader had chosen. The refetch of that page brings the comment in. The library doesn't pin it or hold it locally.
- A new reply leaves sort and page alone. A refetch doesn't bring it into view when its parent shows only some of its replies. So the library keeps the reply under its parent, after the replies already loaded, until a refetch includes it.
- An edit or a delete refreshes the discussion's collections the same way.

If the browser goes offline, a write waits. Its form says it is sending until the connection returns, and then the write goes out. Leaving the page before that loses it.

A write continues if the reader navigates away. It finishes against its own discussion and refreshes that discussion's data. It can't change a different discussion or a provider you have since replaced. If it fails after the reader has moved to another discussion, only the console says so.

## The discussion's identity

`discussionId` is any string that names the page, post or thing under discussion. It does three jobs:

- It goes to every adapter method, so your backend knows which discussion a read or write belongs to.
- It is part of every cache entry. Comments and viewer data for one id never appear under another.
- It decides when a discussion's on-screen state starts fresh.

Everything the reader is doing belongs to the discussion while its `discussionId` stays the same. That includes open reply forms, the current page and sort, expanded replies and the error state. When the id changes, the library mounts a new discussion and that state doesn't carry over. Going from `a` to `b` and back to `a` shows `a` with a clean slate. Rerendering with the same id keeps everything.

The cache survives a change of id. If you read `a` a moment ago, coming back to it can reuse that data while it is fresh. So a single-page app can keep one `ThreadSpoolProvider` above its routes and give `ThreadSpool` a new `discussionId` on each route:

```tsx
function Post({ slug }: { slug: string }) {
  return <ThreadSpool discussionId={slug} />;
}
```

## Change backend or tenant

A provider keeps the adapter it first received for as long as it exists. If you pass a different adapter object, even a copy for the same backend, it throws an error. The cache holds reads and pending writes that belong to one backend, and mixing them with another backend's would show the wrong data.

Create the adapter once and keep it while the provider is mounted. To use another backend, or another tenant of the same backend, remount the provider with a new React `key`:

```tsx
<ThreadSpoolProvider key={tenantId} adapter={adapter} session={session}>
  <ThreadSpool discussionId={slug} />
</ThreadSpoolProvider>
```

A new `key` throws away the provider's cache and the discussions under it, then starts again with the new adapter. Use a value that identifies the backend scope, such as a tenant or workspace id. Don't use the session: a backend scope and a session are different things.

If you pass `adapter` straight to `ThreadSpool`, put the `key` on `ThreadSpool`.

A new `key` with the same adapter also works as a reset. The cache starts empty, so the library reads everything again.

### When the session changes

Signing in, signing out or changing permissions doesn't remount anything. Change `session.sessionKey` and pass the new session object. The library then:

- keeps the loaded comments. They don't depend on who is looking, so the library doesn't read them again.
- selects the new session's viewer. The cache holds viewers per session key and discussion. If that key's viewer is still fresh, the library reuses it. Otherwise it reads the viewer through `getViewer`.

A new key doesn't clear the old viewer. If the person returns to an earlier session within the viewer's cache time, the library can show that session's cached viewer. If you need a fresh read for the same person, for example because their role just changed, use a new `sessionKey` value. See [The session](/guides/writing-an-adapter/#the-session).

Comment cache entries don't include the viewer, so a session change doesn't read comments again. If your backend returns different comments to different people, a session change doesn't refresh them. Remounting with a new `key` starts with an empty cache.

## Where to go next

- [How it works](/concepts/how-it-works/) shows how the adapter, provider, discussion and viewer fit together.
- [Writing an adapter](/guides/writing-an-adapter/) covers what your `create`, `update` and `delete` should return.
- [Configuration](/reference/configuration/) lists every option, including the two cache times.
- [Server rendering](/guides/server-rendering/) explains why the server shows a skeleton and the browser reads the comments.
