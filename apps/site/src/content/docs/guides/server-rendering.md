---
title: Server rendering
description: What renders on the server, what loads in the browser, and what your app must keep the same for both.
---

The server renders the comment form and a loading skeleton. The comments load in the
browser. This guide shows what your app must do, and how to set up the frameworks that
were tested.

## What the server renders

`ThreadSpool` calls none of your adapter's methods on the server, so a slow or
unavailable backend does not delay the page. The server's HTML holds no comments.
After hydration, the browser asks the adapter for the viewer and the first page of
comments.

You cannot put comments into that HTML yourself: the library has no prefetch function,
initial-state prop or cache hydration.

## What your app must do

### Import the stylesheet

The library's JavaScript does not import its CSS. Import it yourself:

```tsx
import "@icouldbreathe/thread-spool/style.css";
```

### Create the adapter once

The server render creates the adapter too, so creating it must not use browser APIs.
Its methods run only in the browser. Keep the same adapter for as long as the provider
is mounted, because a new one throws.

### Give the server and the browser the same inputs

If the first browser render differs from the server's, React reports a hydration
mismatch. Give both the same `discussionId`, `session`, `config`, `discussionOwnerId`,
`locked`, `classNames` and `components`.

The session differs most often, when only one side knows who is signed in. Either
pass the server's session to the browser, or start both signed out and set the session
in an effect.

A custom `SignInPrompt` also renders on the server, when no one is signed in and the
session has `onSignIn`. Do not read `window` or `localStorage` while it renders.

If a page has several React roots, give each root a matching `identifierPrefix` on the
server and in the browser.

## Frameworks

| Framework                          | Tested version | React  |
| ---------------------------------- | -------------- | ------ |
| Next.js, App Router                | 16.5.3         | 19.3.1 |
| React Router, framework mode       | 8.5.5          | 19.3.1 |
| React Router on Cloudflare Workers | 8.5.5          | 19.3.1 |
| Astro                              | 7.5.1          | 19.3.0 |

Each framework can use this component. Next.js needs the `"use client"` line, and the
others ignore it.

```tsx title="Comments.tsx"
"use client";

import "@icouldbreathe/thread-spool/style.css";
import { useState } from "react";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { createAdapter } from "./adapter";

export default function Comments({ discussionId }: { discussionId: string }) {
  const [adapter] = useState(() => createAdapter());
  return (
    <ThreadSpoolProvider adapter={adapter} config={{ allowAnonymous: true }}>
      <ThreadSpool discussionId={discussionId} />
    </ThreadSpoolProvider>
  );
}
```

### Next.js App Router

```tsx title="app/page.tsx"
import Comments from "./Comments";

export default function Page() {
  return <Comments discussionId="my-post" />;
}
```

A Server Component cannot pass functions, such as the adapter, to a client component.
Create them in a `"use client"` file. Server code can still call the error helpers,
such as `isThreadSpoolErrorCode`, and everything in the `schema` entry.

### React Router framework mode

```tsx title="app/routes/home.tsx"
import Comments from "../Comments";

export default function Home() {
  return <Comments discussionId="my-post" />;
}
```

On Cloudflare Workers, the component is the same. Thread Spool does not need the
`nodejs_compat` flag.

### Astro

Add the React integration, then render the component as an island:

```astro title="src/pages/post.astro"
---
import Comments from "../components/Comments.tsx";
---

<Comments client:load discussionId="my-post" />
```

## Next

- [How it works](/concepts/how-it-works/): the two ways to set up a discussion
- [Reading and writing](/concepts/reading-and-writing/): what the browser does after it takes over
- [Writing an adapter](/guides/writing-an-adapter/): the methods and the session
