---
title: How it works
description: What Thread Spool stores, and what the adapter, provider, viewer and session each do.
---

:::caution[Work in progress]
This page is a work in progress.
:::

Thread Spool is the part of a comment section that runs in the reader's browser: the
list, the forms, the pager and the buttons. Everything else is yours. This page
shows where that line falls and how the two sides talk.

## What it stores

Nothing. Thread Spool has no database, no server and no account system. Comments,
authors and permissions all live in your backend.

The library keeps two things, both only while the page is open:

- A cache of what it has read from your adapter, shared by the discussions under one
  provider.
- The state of the interface: which page is showing, which reply is open, what is
  in a form.

It uses no cookies and no browser storage. Reload the page and both start over from
what your backend returns.

## The four parts

```text
ThreadSpoolProvider
├─ adapter      your six methods, which talk to your backend
├─ session      who is signed in (optional)
└─ ThreadSpool  one discussion, found by its discussionId
   ├─ reads comments with adapter.getRoots and adapter.getReplies
   ├─ reads the viewer with adapter.getViewer
   └─ writes with adapter.create, adapter.update and adapter.delete
```

In code:

```tsx
import "@icouldbreathe/thread-spool/style.css";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { adapter } from "./adapter";

export function Comments() {
  return (
    <ThreadSpoolProvider adapter={adapter}>
      <ThreadSpool discussionId="my-page" />
    </ThreadSpoolProvider>
  );
}
```

### The adapter

The adapter is an object with six methods: read top-level comments, read replies,
create, update, delete, and say who the viewer is. It is the only way the library
reaches your data. You write it, and it can call any backend: a REST API,
a database client, a function that returns fixtures.

The adapter runs in the reader's browser, where anyone can change what it sends. It
asks your backend to do things, and your backend decides. [Writing an
adapter](/guides/writing-an-adapter/) covers each method.

### The provider

`ThreadSpoolProvider` holds what every discussion below it shares: the adapter, the
session and the [configuration](/reference/configuration/). It also owns the cache.
Two discussions under one provider share it. Two providers never do.

A provider keeps the first adapter it receives for as long as it is mounted, so
create the adapter once. You can skip the provider and give `ThreadSpool` an
`adapter` directly, and it makes a provider of its own. Use an explicit provider
when several discussions on a page should share one adapter and one cache.

### The discussion

`ThreadSpool` draws one discussion: the comment form, the list of comments, the
replies and the pager. It knows the discussion only by `discussionId`, a string you
choose, and passes that id to every adapter method. Comments with the same id
appear together. [Comments and replies](/concepts/comments-and-replies/) describes
how the list is built.

### The viewer

The viewer is the adapter's answer to "who is looking at this discussion, and what
may they do here?" It has an account `id` (`null` when signed out) and six
permissions: comment, reply, and edit or delete their own or anyone's. The library
asks for it with `getViewer` and keeps the answer for each session and discussion.
By default it counts the answer as fresh for five minutes.

The viewer is not the same as the session. The session is who your sign-in system
says is signed in. It decides whether the interface shows a name or a "Sign in"
button. The viewer is your comment backend's answer, and it decides what is offered.
[Authors and permissions](/concepts/authors-and-permissions/) explains the
difference, and [the session](/guides/writing-an-adapter/#the-session) shows how to
pass one in.

## The backend decides

The interface only offers what the viewer may do. It does not enforce it.

When `getViewer` says a person cannot edit, the Edit button is not drawn. That is a
convenience. Nothing stops someone calling your backend directly. So your backend
must check every write itself: who the person is, whether the comment is theirs,
whether the edit window is open, and whether the discussion is locked. The library's
own checks, such as a form's length limit, are no different: your backend has the
last word.

Two details show this:

- While the viewer is loading, or if loading it fails, the comment form and Reply
  are offered. Edit and Delete are not. Your backend must still refuse whatever the
  person was not allowed to do.
- Your backend also decides what a comment's body looks like. You must make any
  HTML you send in `body.rendered` safe. Without it, the library shows the source
  as plain text. See [Markdown](/guides/markdown/).

[Permissions and moderation](/guides/permissions-and-moderation/) describes how to
set the viewer's answers and check them on your server.

## What the server and the browser render

On the server, `ThreadSpool` renders a loading skeleton and does not call your
adapter. The comments and the viewer load in the browser. A reader without JavaScript sees the
skeleton, not the comments.

So the server never needs your backend to render the page. Give the server and the
first browser render the same inputs: the same `discussionId`, session,
configuration and presentation props. There is no way to prefetch comments or pass
them in as initial state.

The stylesheet is a separate import, as shown in [Getting
started](/introduction/getting-started/). [Server rendering](/guides/server-rendering/)
covers frameworks and the details.

## Reading and writing

A read starts in the discussion. It asks the adapter, the adapter asks your backend,
and the answer goes into the cache. A write starts in a form: the form calls the adapter, your backend saves the
comment, and the discussion then reads again, so what your backend returns is what
the reader sees. [Reading and
writing](/concepts/reading-and-writing/) covers how long reads stay fresh and
what happens after a write.

## Where to go next

- [Writing an adapter](/guides/writing-an-adapter/) shows how to write the part you own.
- [Authors and permissions](/concepts/authors-and-permissions/) covers guests,
  accounts and the viewer.
- [Configuration](/reference/configuration/) lists every option.
