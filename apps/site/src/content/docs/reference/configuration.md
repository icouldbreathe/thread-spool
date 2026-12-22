---
title: Configuration
description: The props of ThreadSpoolProvider and ThreadSpool, and every config option with its default.
---

:::caution[Work in progress]
This page is a work in progress.
:::

This page lists the props of `ThreadSpoolProvider` and `ThreadSpool`, and every option in
`config`. The defaults suit most pages, so set only what you need.

## Two ways to mount

```tsx
// With a provider: sections share one adapter, session, configuration and cache.
<ThreadSpoolProvider adapter={adapter} session={session} config={config}>
  <ThreadSpool discussionId="my-page" />
</ThreadSpoolProvider>

// On its own: one discussion, with its own provider.
<ThreadSpool adapter={adapter} session={session} config={config} discussionId="my-page" />
```

Pass `adapter` to `ThreadSpool` and it creates its own provider. Leave `adapter` out and
it uses the surrounding provider, which owns `session` and `config`. Passing either one
to `ThreadSpool` without an `adapter` is a type error, and throws at runtime for
callers without types.

Presentation props (`discussionId`, `discussionOwnerId`, `locked`, `classNames`,
`components`) belong to each `ThreadSpool`, in both modes.

A provider keeps its first `adapter` while it is mounted, and a different adapter
object throws. To change backend, remount with a new `key`; see
[Reading and writing](/concepts/reading-and-writing/).

## Props

### `ThreadSpoolProvider`

| Prop       | Type                 | Description                                                                                  |
| ---------- | -------------------- | -------------------------------------------------------------------------------------------- |
| `adapter`  | `ThreadSpoolAdapter` | Required. Reads and writes comments; see [Writing an adapter](/guides/writing-an-adapter/).  |
| `session`  | `ThreadSpoolSession` | Who is signed in. Defaults to `{ sessionKey: null, user: null }`, with no sign-in callbacks. |
| `config`   | `ThreadSpoolConfig`  | The options below. Omitted options use their defaults.                                       |
| `children` | `ReactNode`          | Usually one or more `ThreadSpool` sections.                                                  |

### `ThreadSpool`

| Prop                           | Type                    | Description                                                                                                                                                                 |
| ------------------------------ | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `discussionId`                 | `string`                | Required. Names the discussion and is passed to every adapter method. A new value mounts a different discussion; see [Reading and writing](/concepts/reading-and-writing/). |
| `discussionOwnerId`            | `string`                | The account `id` of whoever owns the page, such as an article's author. Comments by that account get the "Author" mark.                                                     |
| `locked`                       | `boolean`               | Open by default. Set `true` to shut the comment form and stop offering Reply. Editing and deleting still work. Your backend must refuse the writes too.                     |
| `classNames`                   | `ThreadSpoolClassNames` | Extra classes on parts of the discussion. See [Customizing](#customizing).                                                                                                  |
| `components`                   | `ThreadSpoolComponents` | Replacements for the comment body and the sign-in prompt. See [Customizing](#customizing).                                                                                  |
| `adapter`, `session`, `config` | as on the provider      | Only without a surrounding provider.                                                                                                                                        |

### `session`

Replace the object whenever its values change. This does not remount anything. A
supplied object must include both `sessionKey` and `user`.

| Field        | Type                                                  | Description                                                                                                     |
| ------------ | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `sessionKey` | `string \| null`                                      | Change it on sign-in, sign-out, refresh or a change of permissions. The viewer is read again for a new key.     |
| `user`       | `{ displayName: string; avatarUrl?: string } \| null` | The signed-in person, or `null`.                                                                                |
| `onSignIn`   | `() => void \| Promise<void>`                         | Called when a visitor asks to sign in. A sign-in button shows only when this is set and nobody is signed in.    |
| `onSignOut`  | `() => void \| Promise<void>`                         | Called when a person asks to sign out. A sign-out button shows beside a signed-in person only when this is set. |

The session does not grant permissions; the adapter's viewer does. See
[Authors and permissions](/concepts/authors-and-permissions/).

## Options

Pass these as `config`. An omitted or `undefined` option uses its default. An invalid
value makes the provider throw an error naming the option; it never clamps it.

| Rule                                | Options                                                                              |
| ----------------------------------- | ------------------------------------------------------------------------------------ |
| Whole number, at least 1            | `commentsPerPage`, `replyFetchSize`, `replyRevealIncrement`, `collapsedCommentLines` |
| Whole number, at least 0            | `replyPreviewSize`, `maxIndentationDepth`                                            |
| Whole number, at least 0, or `null` | `maxReplyDepth`                                                                      |
| `"all"`, `"first"` or `"none"`      | `profiles`                                                                           |
| See their rows below                | `sortOptions`, `formHelp`, `identityProviders`                                       |

The other options are not checked.

### Who can post

| Option                 | Type               | Default           | Description                                                                                                                                     |
| ---------------------- | ------------------ | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `allowAnonymous`       | `boolean`          | `false`           | Lets a visitor who is not signed in post under a name they type. Your backend decides whether the post is accepted.                             |
| `maxCommentLength`     | `number`           | `2000`            | The longest comment, in characters, that the forms accept.                                                                                      |
| `maxDisplayNameLength` | `number`           | `30`              | The longest guest name, in characters.                                                                                                          |
| `inputMimeType`        | `string`           | `"text/markdown"` | The MIME type the forms set on a comment's `source`. Use `"text/plain"` for a backend that stores plain text. Any non-empty string is accepted. |
| `formHelp`             | `FormHelp \| null` | `null`            | Adds a "?" button to the comment, reply and edit forms that opens help you write. `null` shows no button. See [Form help](#form-help).          |

#### Form help

```tsx
const config = {
  formHelp: {
    information: { title: "Discussion rules", body: "Be kind.\nStay on topic." },
    formatting: {
      title: "Formatting",
      formats: [
        { label: "Bold", syntax: "**text**" },
        { label: "Quote", syntax: "> text" },
      ],
    },
  },
};
```

| Field                | Description                                                            |
| -------------------- | ---------------------------------------------------------------------- |
| `information.title`  | Heads the section.                                                     |
| `information.body`   | Plain text. Line breaks are kept, and a blank line starts a paragraph. |
| `formatting.title`   | Heads the section, which is listed below the information.              |
| `formatting.formats` | A list of `{ label, syntax }`: what it produces, and what to type.     |

Give `information`, `formatting` or both. Every title, body, label and syntax must be
non-empty, and `formats` must have at least one entry. The library supplies no
wording, because only you know what your renderer supports. The section titles name
the button for assistive technology. The help is a native popover. A browser without
popovers shows neither the help nor the button.

### Pages and replies

| Option                 | Type                  | Default           | Description                                                                                                        |
| ---------------------- | --------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| `commentsPerPage`      | `number`              | `5`               | Top-level comments per page. Sent to `getRoots` as `limit`.                                                        |
| `replyPreviewSize`     | `number`              | `3`               | Direct replies requested with each top-level comment, as `previewLimit`. `0` shows none until a reader opens them. |
| `replyFetchSize`       | `number`              | `15`              | Most direct replies one `getReplies` call returns, as `limit`.                                                     |
| `replyRevealIncrement` | `number`              | `5`               | Most replies shown by one press of "Load more replies". Keep it no larger than `replyFetchSize`.                   |
| `maxReplyDepth`        | `number \| null`      | `null`            | How deeply replies may nest. Top-level comments are depth 0. `null` sets no limit.                                 |
| `maxIndentationDepth`  | `number`              | `3`               | How many levels of nested replies are indented. Deeper ones stay at that indentation.                              |
| `sortOptions`          | `CommentSortOption[]` | newest and oldest | The orders a reader can choose. See below.                                                                         |

Changing `commentsPerPage`, `replyPreviewSize` or `replyFetchSize` at runtime selects
different cache entries. [Comments and replies](/concepts/comments-and-replies/)
explains how these fit together.

`sortOptions` is a list of `{ value, label }`; the default is
`{ value: "newest", label: "Newest" }` and `{ value: "oldest", label: "Oldest" }`.

- It must contain `"newest"`. That option starts selected wherever it sits in the
  list, and a new top-level comment returns the reader to it.
- Every `value` must be distinct, and every `value` and `label` non-empty.
- Each `value` reaches `getRoots` as `sortBy`, so your adapter must handle every one
  you list.
- One option hides the sort control.
- If you remove the option a reader picked, they return to `"newest"` on the same page
  number.

### Authors and headers

| Option                          | Type                                  | Default | Description                                                                                                         |
| ------------------------------- | ------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
| `showSignedInMark`              | `boolean`                             | `true`  | Marks every signed-in author "Signed in". It says they signed in, not that anyone checked who they are.             |
| `signedInMarkUrl`               | `string \| null`                      | `null`  | An image URL to draw as that mark. `null` uses the library's check in a disc.                                       |
| `profiles`                      | `"all" \| "first" \| "none"`          | `"all"` | Which of an author's profiles a header shows: all, the first your backend sent, or none.                            |
| `identityProviders`             | `Record<string, { label; iconUrl? }>` | `{}`    | Names and logos of profile providers, keyed by the profile's `provider`. See below.                                 |
| `showGeneratedTag`              | `boolean`                             | `true`  | Gives a signed-in author with no profile on show, and no `tag` from your backend, a nickname such as `#cozy-otter`. |
| `showAuthorBadge`               | `boolean`                             | `true`  | Marks comments by the discussion owner "Author".                                                                    |
| `defaultAuthenticatedAvatarUrl` | `string \| null`                      | `null`  | A picture for a signed-in author or viewer whose own is missing or fails to load. `null` uses the person's initial. |
| `defaultGuestAvatarUrl`         | `string \| null`                      | `null`  | A picture for a guest whose own is missing or fails to load. `null` uses a silhouette.                              |

`identityProviders` takes an entry per provider, for example
`{ github: { label: "GitHub", iconUrl: "/icons/github.svg" } }`. The library knows no
provider: an unlisted one is named by its id and led by a globe. Every `label`, and
every `iconUrl` you give, must be a non-empty string.

The library draws logo and mark images (`iconUrl`, `signedInMarkUrl`) as masks, in grey.
Use a single-colour image on a transparent ground. An image from another origin needs
CORS headers, and your content security policy must allow it. A URL that fails to load
leaves its space empty and reports no error. Each default avatar is one URL shared by
everyone it covers.

### Long comments

| Option                  | Type      | Default | Description                                                                                                   |
| ----------------------- | --------- | ------- | ------------------------------------------------------------------------------------------------------------- |
| `collapseLongComments`  | `boolean` | `true`  | Cuts a tall comment short, with a fade and a "Show more" button. The height decides, not the character count. |
| `collapsedCommentLines` | `number`  | `14`    | Lines kept in view. A comment collapses only when it runs a quarter past this.                                |

### Caching

| Option                | Type     | Default  | Description                                                                                   |
| --------------------- | -------- | -------- | --------------------------------------------------------------------------------------------- |
| `commentsStaleTimeMs` | `number` | `30000`  | How long fetched comments and replies stay fresh, in milliseconds. It does not start polling. |
| `viewerCacheTimeMs`   | `number` | `300000` | How long what the viewer may do is cached before it is fetched again, in milliseconds.        |

See [Reading and writing](/concepts/reading-and-writing/) for what fresh means and what
a write refreshes.

## Customizing

`classNames` and `components` are props of `ThreadSpool`, not part of `config`.

| Prop         | Keys                                                                                                                  |
| ------------ | --------------------------------------------------------------------------------------------------------------------- |
| `classNames` | `root` (the discussion), `comment`, `form` (each comment, reply and edit form), `reply` (each reply in a thread)      |
| `components` | `CommentContent`, which receives `comment` and `className`; `SignInPrompt`, which receives `onSignIn` and `className` |

See [Customizing](/styling/customizing/) for how to use them, and
[CSS custom properties](/reference/css-properties/) for theming.

## Reading the settings

Components under a `ThreadSpoolProvider` can call `useThreadSpoolConfig()`, which
returns every option with its default filled in, `useThreadSpoolAdapter()` and
`useThreadSpoolSession()`. See [API](/reference/api/).
