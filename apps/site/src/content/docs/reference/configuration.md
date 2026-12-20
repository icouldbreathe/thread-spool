---
title: Configuration
description: Everything you can set on a discussion.
---

Everything you can set on a discussion: the options on `ThreadSpoolProvider`, the
props of `ThreadSpool`, and the two ways to change how it looks and what it renders.
The defaults suit most pages, so set only what you need.

## Two ways to mount

```tsx
// With a provider, to share one adapter, session and configuration across sections.
<ThreadSpoolProvider adapter={adapter} session={session} config={config}>
  <ThreadSpool discussionId="my-page" />
</ThreadSpoolProvider>

// On its own, for a single discussion.
<ThreadSpool adapter={adapter} session={session} config={config} discussionId="my-page" />
```

Passing `adapter` to `ThreadSpool` creates its own provider. Without one, it uses the
surrounding provider, and `session` and `config` belong to that provider: passing
them to `ThreadSpool` without an adapter throws.

## Props

On `ThreadSpoolProvider`:

| Prop      | Type                  | Description                                                                                     |
| --------- | --------------------- | ----------------------------------------------------------------------------------------------- |
| `adapter` | `ThreadSpoolAdapter`  | Required. Reads and writes comments; see [Writing an adapter](/guides/writing-an-adapter/).           |
| `session` | `ThreadSpoolSession`  | Who is signed in, with `onSignIn` and `onSignOut` callbacks. Defaults to signed out.            |
| `config`  | `ThreadSpoolConfig`   | The options below. Omitted options use their defaults.                                          |

On `ThreadSpool`:

| Prop                | Type                     | Description                                                                                          |
| ------------------- | ------------------------ | ---------------------------------------------------------------------------------------------------- |
| `discussionId`      | `string`                 | Required. Names the discussion, and is passed to every adapter method. Changing it shows a different discussion. |
| `discussionOwnerId` | `string`                 | The account `id` of the person who owns the page, such as an article's author. Their comments are marked "Author". |
| `locked`            | `boolean`                | Takes no new comments: the form is shut and Reply is not offered. Your backend must refuse the writes too. |
| `classNames`        | `ThreadSpoolClassNames`  | Extra classes on parts of the discussion; see [Customizing](#customizing).                           |
| `components`        | `ThreadSpoolComponents`  | Replacements for the comment body and the sign-in prompt; see [Customizing](#customizing).           |
| `adapter`, `session`, `config` | as above      | Only without a surrounding provider.                                                                 |

## Options

Pass these as the provider's `config`. An invalid value, such as a page size of 0,
makes the provider throw rather than quietly choosing another.

### Who can post

| Option           | Default | Description                                                                                        |
| ---------------- | ------- | -------------------------------------------------------------------------------------------------- |
| `allowAnonymous` | `false` | Lets a visitor who is not signed in post under a name they type. Your backend decides whether the post is accepted. |
| `maxCommentLength`     | `2000` | The longest comment, in characters, that the form accepts. |
| `maxDisplayNameLength` | `30`   | The longest guest name, in characters. |
| `inputMimeType`  | `"text/markdown"` | The MIME type set on what the forms submit. Use `"text/plain"` for a backend that stores plain text. |
| `formHelp`       | `null`  | Adds a "?" button to the forms that opens help you write: `information` (a `title` and a `body` of rules) and `formatting` (a `title` and a list of `formats`, each a `label` and the `syntax` to type). The library supplies no wording, since only you know what your renderer supports. |

### Pages and replies

| Option                 | Default               | Description                                                                                  |
| ---------------------- | --------------------- | -------------------------------------------------------------------------------------------- |
| `commentsPerPage`      | `5`                   | Top-level comments per page.                                                                 |
| `replyPreviewSize`     | `3`                   | Direct replies requested with each top-level comment. `0` shows none until opened.            |
| `replyFetchSize`       | `15`                  | Replies fetched by one read once a comment's replies are opened.                             |
| `replyRevealIncrement` | `5`                   | Replies revealed by one press of "Load more replies".                                        |
| `maxReplyDepth`        | `null`                | How deeply replies may nest; top-level comments are depth 0. `null` means no limit.           |
| `maxIndentationDepth`  | `3`                   | How far nested replies are indented. Deeper ones stay at this indentation.                   |
| `sortOptions`          | newest and oldest     | The orders a reader can choose, as `{ value, label }`. It must include `"newest"`, which starts selected. Each `value` reaches your adapter as `sortBy`, so implement every one you list. One option hides the sort control. |

### Authors and headers

| Option                          | Default  | Description                                                                         |
| ------------------------------- | -------- | ----------------------------------------------------------------------------------- |
| `showSignedInMark`              | `true`   | Marks every signed-in author "Signed in".                                           |
| `signedInMarkUrl`               | `null`   | An image URL for that mark, instead of the library's check.                         |
| `profiles`                      | `"all"`  | Which of an author's profiles to show: `"all"`, `"first"` or `"none"`.              |
| `identityProviders`             | `{}`     | Names and logos for profile providers, keyed by id: `{ github: { label: "GitHub", iconUrl: "/github.svg" } }`. Unlisted ones show their id. |
| `showGeneratedTag`              | `true`   | Gives a signed-in author with no profile on show a nickname such as `#cozy-otter`.  |
| `showAuthorBadge`               | `true`   | Marks the discussion owner's comments "Author".                                     |
| `defaultAuthenticatedAvatarUrl` | `null`   | A picture for signed-in people whose own is missing. `null` uses their initial.     |
| `defaultGuestAvatarUrl`         | `null`   | A picture for guests whose own is missing. `null` uses a silhouette.                |

Logo and mark images are drawn as masks, in grey, so use a single-colour image on a
transparent ground, from your own origin or with CORS headers.

### Long comments

| Option                  | Default | Description                                                                                       |
| ----------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| `collapseLongComments`  | `true`  | Cuts a tall comment short behind a "Show more" button.                                            |
| `collapsedCommentLines` | `14`    | Lines kept in view. A comment collapses only when it runs a quarter past this.                    |

### Caching

| Option                | Default  | Description                                                                         |
| --------------------- | -------- | ----------------------------------------------------------------------------------- |
| `commentsStaleTimeMs` | `30000`  | How long fetched comments stay fresh, in milliseconds. It does not start polling.   |
| `viewerCacheTimeMs`   | `300000` | How long what the viewer may do is cached before it is fetched again.               |

## Customizing

`classNames` adds your classes beside the library's, on four parts: `root` (the whole
discussion), `comment` (each comment), `form` (each comment, reply and edit form) and
`reply` (each reply in a thread).

`components` replaces two pieces: `CommentContent`, which draws a comment's body from
the `comment` it receives, and `SignInPrompt`, which draws the sign-in block and
receives `onSignIn`. Each replacement also receives a `className`, which it should
pass on to its outer element.

```tsx
<ThreadSpool
  discussionId="my-page"
  classNames={{ root: "my-comments" }}
  components={{
    CommentContent: ({ comment, className }) => (
      <MyMarkdown className={className} source={comment.body.source.value} />
    ),
  }}
/>
```

Colours, spacing and the rest are plain CSS; see
[Styling](/getting-started/#style-it) and the
[example palettes](/styling/palettes/). The
[styling reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/styling.md) lists every property.

## Reading the settings

Components under a `ThreadSpoolProvider` can read the provider's state with
`useThreadSpoolConfig()` (every option, with defaults filled in),
`useThreadSpoolAdapter()` and `useThreadSpoolSession()`.
