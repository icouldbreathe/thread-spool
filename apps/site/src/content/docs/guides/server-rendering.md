---
title: Server rendering
description: What renders on the server, what loads in the browser, and what your app must keep the same for both.
---

:::caution[Work in progress]
This page is a work in progress.

Only Astro is shown. Next.js and Remix have not been tested.
:::

You can import and render Thread Spool in an app that renders React on a server.
This guide covers what the server draws, what you must keep the same on the server
and in the browser, and what you cannot do.

[How it works](/concepts/how-it-works/) gives the short version: the server renders
a loading skeleton, and the comments load in the browser. This page adds the details.

## What the server renders

On the server, `ThreadSpool` draws the discussion's frame: the comment form and a
loading skeleton where the comments go. It calls none of your adapter's methods.

That has three consequences:

- The server render does not need your comment backend, so a slow or unavailable
  backend does not affect it.
- The library needs no browser globals to render. The package's own check runs
  `renderToString` from `react-dom/server` in Node, with no `window`, `document` or
  `localStorage`, and with an adapter that throws if the library calls any method.
- The server's HTML contains no comments. Anything that reads the HTML without
  running JavaScript sees the skeleton, not the discussion.

After the page hydrates, the browser asks your adapter for the viewer and the first
page of comments, and the skeleton gives way to them. [Comments and
replies](/concepts/comments-and-replies/) describes how the list is built.

## What you need to do

### Import the stylesheet

The stylesheet is a separate file. The library's JavaScript does not import it, so
the server needs no CSS loader.

```tsx
import "@icouldbreathe/thread-spool/style.css";
```

Put this import in the file that renders `ThreadSpool`, or anywhere your framework
collects CSS from. Your framework or bundler then adds the CSS to the page, as it
does for any other stylesheet you import from a package. Without the stylesheet the
discussion is unstyled. To load it another way, the file is `dist/style.css` in the
package.

### Create the adapter once

Your app builds the adapter during the server render, even though the server never
calls it. This gives two rules:

- Building it must not touch browser-only APIs. Methods that call `fetch` are fine,
  because the library calls them only in the browser.
- Give the provider the same adapter for as long as it is mounted. A different
  reference throws. Create it once, for example with a lazy `useState` initializer:

```tsx
const [adapter] = useState(() => createAdapter());
```

Because the adapter's methods run in the browser, a relative URL such as
`/api/comments` works as it does in any browser `fetch`. [Writing an adapter](/guides/writing-an-adapter/)
covers the methods.

### Give the server and the browser the same inputs

The first browser render must produce the same markup as the server. If it does not,
React reports a hydration mismatch. Keep these inputs the same on both sides:

| Input                                                     | Where it goes         |
| --------------------------------------------------------- | --------------------- |
| `discussionId`                                            | `ThreadSpool`         |
| `session`                                                 | `ThreadSpoolProvider` |
| `config`                                                  | `ThreadSpoolProvider` |
| `discussionOwnerId`, `locked`, `classNames`, `components` | `ThreadSpool`         |

These inputs shape the server markup. For example, the comment form is disabled and
reads "Sign in to post" when `session` has no user and `allowAnonymous` is off. If
the browser's session differs from the server's, the form differs too.

If you pass `adapter`, `session` and `config` straight to `ThreadSpool` instead of
using a provider, the same rule applies. See [How it works](/concepts/how-it-works/)
for the two ways to set it up.

A value that exists in only one place breaks this. The `session` is the common
case: the server may know who is signed in (from a cookie) while the browser does
not, or the other way round. Use one of two fixes:

- Pass the same session to the server render and to the first browser render. For
  example, have your framework serialize the server's session into the page and read
  it back on the client.
- Start both sides signed out, then update the session after hydration:

```tsx
import { useEffect, useMemo, useState } from "react";
import type { ThreadSpoolSession } from "@icouldbreathe/thread-spool";

const signedOut: ThreadSpoolSession = { sessionKey: null, user: null };

function useSession() {
  const [user, setUser] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => {
    // Your own call. It runs in the browser only.
    loadCurrentUser().then(setUser);
  }, []);
  return useMemo<ThreadSpoolSession>(
    () => (user ? { sessionKey: user.id, user: { displayName: user.name } } : signedOut),
    [user],
  );
}
```

Changing the session after hydration keeps the provider and its cache, and the
library uses the viewer for the new `sessionKey`. See
[the session](/guides/writing-an-adapter/#the-session). Any other input
that you read from the browser, such as a `classNames` value chosen from local
storage, has the same problem and the same two fixes.

### Hydrate the normal way

Use your framework's usual React hydration. Thread Spool has no hydration function
of its own.

If a page has several separate React roots, each with a discussion, the library's forms
use React's `useId` for their labels and descriptions. You or
your framework must set matching identifier prefixes for the server and the browser
in each root. The library does not do this.

## An example: an Astro island

This site is an Astro app with the React integration. Its landing-page demo is a
Thread Spool discussion rendered as an island. Here are the pieces, simplified:

```js title="astro.config.mjs"
import react from "@astrojs/react";
import { defineConfig } from "astro/config";

export default defineConfig({
  integrations: [react()],
});
```

```tsx title="src/components/Comments.tsx"
import "@icouldbreathe/thread-spool/style.css";
import { useState } from "react";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { createAdapter } from "../adapter";

export default function Comments({ discussionId }: { discussionId: string }) {
  const [adapter] = useState(() => createAdapter());
  return (
    <ThreadSpoolProvider adapter={adapter} config={{ allowAnonymous: true }}>
      <ThreadSpool discussionId={discussionId} />
    </ThreadSpoolProvider>
  );
}
```

```astro title="src/pages/post.astro"
---
import Comments from "../components/Comments.tsx";
---

<Comments client:load discussionId="my-post" />
```

The demo on the landing page does the same, with `<Demo client:load />`. Its
stylesheet import sits at the top of the component file, as above. In the site's
built HTML, the island's markup contains the "Loading comments" skeleton, and the
`astro-island` element carries the attributes `ssr` and `client="load"`.

This page gives no code for other frameworks, such as Next.js or Remix, because
nothing in this repository tests them. The rules above do not depend on the framework.

## What is not available

You cannot put comments into the server's HTML:

- No prefetch function. The library does not read comments on the server.
- No initial-state prop. You cannot pass comments, a viewer or a page of results in.
- No cache injection or cache hydration. You cannot fill the library's cache from
  the server, and the library gives you no access to the cache. See
  [Reading and writing](/concepts/reading-and-writing/) for how the cache behaves in
  the browser.

Rendering the comments on the server is deferred.

## Where to go next

- [Getting started](/introduction/getting-started/) sets up a first discussion.
- [Reading and writing](/concepts/reading-and-writing/) explains what the browser
  does once it takes over.
- [Writing an adapter](/guides/writing-an-adapter/) covers the methods and the
  session.
