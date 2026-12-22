---
title: Comments and replies
description: How a discussion is shaped on screen, and which options change it.
---

:::caution[Work in progress]
This page is a work in progress.
:::

A discussion is a tree of comments, and the library never loads the whole tree at once.
It loads a small piece, then asks your adapter for the next piece when the reader wants
it. This page describes what a reader sees and the options that change it. Defaults are in
[Configuration](/reference/configuration/).

## Roots and replies

A **root** is a top-level comment. A **reply** is a comment with a `parentId`, and it
can have replies of its own. Roots are numbered into pages. Replies sit under their
parent, joined to it by a thread line.

Every comment arrives with `directReplyCount`, the number of its direct replies. Your
backend supplies it. The library does not count the replies it has loaded. It uses the
number to decide whether a comment has replies to fetch, and for the reply toggle
("Hide 3 replies"), before every reply is loaded.

Each read has a limit, and your adapter must honour it:

| Read         | Asks for                                       | Limit sent to the adapter                                        |
| ------------ | ---------------------------------------------- | ---------------------------------------------------------------- |
| `getRoots`   | One page of roots, each with a few replies     | `limit` (`commentsPerPage`), `previewLimit` (`replyPreviewSize`) |
| `getReplies` | The next slice of one comment's direct replies | `limit` (`replyFetchSize`)                                       |

With the defaults, the first read asks for 5 roots and up to 3 replies under each. An
adapter that honours these limits returns at most 20 comments for the first screen.
Everything else waits until the reader asks for it.

## Pages

Roots appear a page at a time, with Previous and Next controls. When the total is known,
the pager also shows numbered pages. A new page replaces the old one. A discussion with one page shows no pager.

If your adapter returns `totalRootCount`, the pager knows how many pages exist and
corrects a page number that is too high. Without the count, the pager works from
`hasNextPage` and reads "Page 3", with no total. Next then waits until the page has
loaded. If a page fails to load, the reader can try again or pick another.

When the list is taller than the window, the pager repeats under the list, so a reader
at the bottom does not have to scroll back up.

Option: `commentsPerPage`.

## Sorting

Readers choose the order of roots from a sort control. The library never sorts. It sends
your adapter the chosen value as `sortBy`, and the adapter returns the roots in that
order. A comment's replies always come oldest first.

`sortOptions` lists the orders on offer, as `{ value, label }` pairs:

```tsx
const config = {
  sortOptions: [
    { value: "newest", label: "Newest" },
    { value: "oldest", label: "Oldest" },
    { value: "top", label: "Most replies" }, // your adapter must understand "top"
  ],
};
```

Three rules apply:

- The list must contain `"newest"`. It is selected to begin with.
- Your adapter must implement every `value` you list. `oldest` must be the exact
  reverse of `newest`, ties included, so a comment keeps its place between reads.
- With one option, the sort control is hidden.

When a reader posts a new root comment, the discussion returns to `newest` and page one,
so the new comment is on screen.

## Replies and `continuation`

Under each root, the reader sees a preview: the first `replyPreviewSize` replies that came
with the page. Set it to `0` to show no replies until the reader opens them.

The rest of the replies load on demand. When a reader presses **Load more replies**, the
library calls `getReplies` for that parent, starting from the oldest reply. The adapter
returns a slice:

```ts
{
  items: [/* up to replyFetchSize replies */],
  continuation: "30", // an opaque string, or null when there are no more
}
```

The `continuation` is a bookmark that belongs to your adapter. It can be an offset, a
cursor or a timestamp. The library never reads it. It passes the string back on the next
call to get the next slice. A `null` means the replies are complete. A slice can be
short, or even empty, and still carry a `continuation`.

Two separate numbers shape this:

- `replyFetchSize` (default 15) is how many replies one adapter call returns.
- `replyRevealIncrement` (default 5) is how many more replies one press shows.

Keep `replyFetchSize` at least as large as `replyRevealIncrement` and `replyPreviewSize`.
One press makes one call, so a smaller fetch shows fewer replies per press, or none on
the first.

With the defaults, one fetch brings 15 replies and three presses show them. The library
uses the replies it already has before it calls the adapter again. While the full list
loads, the preview stays on screen. The loaded replies replace it once they cover it.

A comment with no replies starts no reply query. A comment with a positive
`directReplyCount`, a preview or a `continuation` gets a reply list. Collapsing a branch
with the **Hide** toggle keeps how many replies the reader had revealed.

When a reader posts a reply, the library keeps it in place under its parent, even if the
parent shows only some of its replies. If the reader had hidden those replies, they open
again. See [Reading and writing](/concepts/reading-and-writing/) for what refreshes after a write.

Options: `replyPreviewSize`, `replyFetchSize`, `replyRevealIncrement`.

## Nesting depth

Replies can nest as deep as your data goes. Two options limit this, each in a different
way.

- `maxReplyDepth` limits the **structure**. Roots are depth 0, so `maxReplyDepth: 2`
  allows replies to replies, and no more. A comment at the limit has no Reply button,
  and replies below it are not shown. The default, `null`, sets no limit. If your
  adapter sends replies deeper than the limit, the library hides them and logs a
  warning to the console. `0` allows roots only.
- `maxIndentationDepth` limits the **drawing**. Replies indent one step per level, up
  to this many levels (default 3). Deeper replies stay at the last indent, so a long
  chain does not run out of width. In a narrow container the indent stops sooner.

With the defaults, a reply nine levels down is drawn at the same indent as one three
levels down. It is still the child of its own parent, because only the drawing is capped.

## Deleted comments that keep their place

Deleting a comment that has replies would orphan them. Instead, your backend can send the
comment as a **tombstone**: a node with `kind: "tombstone"`, an `id`, a `parentId` and a
reply count, and nothing else.

```ts
{
  kind: "tombstone",
  view: { tombstone: { id: "c7", parentId: null }, directReplyCount: 4 },
  replies: null,
}
```

The reader sees "Deleted comment" where the comment was, with its replies still under
it. A tombstone has no body, author or time, and no Reply, Edit or Delete. The replies
under it are ordinary comments. Readers can answer them as usual, if `maxReplyDepth`
allows it.

Your backend decides what happens to a deleted comment:

- Remove a comment with no replies. It disappears.
- Send a tombstone for a comment that has replies. Its place stays.
- Remove the whole branch. It leaves the screen.

The library has no option for this. It calls your adapter's `delete`, then draws
whatever the next read returns.

## Long comments

A tall comment is cut short, with a fade and a **Show more** button.

- The cut depends on height, not characters. The library measures the rendered body, so
  a few characters can still render tall.
- `collapsedCommentLines` (default 14) is how many lines stay in view. A comment
  collapses only when it runs a quarter past that, so the button never hides just a
  line or two.
- Once a reader presses Show more, the comment stays open.
- `collapseLongComments: false` turns the cut off.
- Until the browser has measured a comment, nothing is cut. A server render, or a
  visitor without scripts, gets the whole text.

These options change what readers see. `maxCommentLength` (default 2,000) is a separate
limit on what the form accepts.

Options: `collapseLongComments`, `collapsedCommentLines`.

## What a comment body is

A comment body has two forms of the same text.

```ts
body: {
  source:   { value: "Hello **world**", mimeType: "text/markdown" },
  rendered: { value: "<p>Hello <strong>world</strong></p>", mimeType: "text/html" },
}
```

- **`source`** is what the writer typed. The forms send it, marked with the MIME type in
  `inputMimeType` (default `"text/markdown"`).
- **`rendered`** is optional. It is display-ready HTML that your backend produces when
  it saves the comment.

The library does not parse Markdown. It shows `rendered` as HTML if present. Otherwise
it shows `source` as plain text, with line breaks kept. A backend that stores plain text
sends no `rendered` and sets `inputMimeType` to `"text/plain"`.

The library puts `rendered` into the page as HTML, so your backend must sanitise it. It
must also drop any `data-thread-*` attribute, because the thread lines find their parts
by those names. The [Markdown guide](/guides/markdown/) covers rendering and
sanitising. To draw the body yourself in the browser, replace `CommentContent`; see
[Customizing](/reference/configuration/#customizing).

Option: `inputMimeType`.

## Which options tune what

| What you want to change                   | Options                                         |
| ----------------------------------------- | ----------------------------------------------- |
| How many roots a page holds               | `commentsPerPage`                               |
| The orders a reader can pick              | `sortOptions`                                   |
| How many replies show with each root      | `replyPreviewSize`                              |
| How many replies one adapter call returns | `replyFetchSize`                                |
| How many replies one press shows          | `replyRevealIncrement`                          |
| How deep replies can go                   | `maxReplyDepth`                                 |
| How far replies indent                    | `maxIndentationDepth`                           |
| When and how a long comment is cut        | `collapseLongComments`, `collapsedCommentLines` |
| The MIME type the forms send              | `inputMimeType`                                 |

The numeric options must be whole numbers. `commentsPerPage`, `replyFetchSize`,
`replyRevealIncrement` and `collapsedCommentLines` need at least 1. `replyPreviewSize`,
`maxIndentationDepth` and `maxReplyDepth` accept `0`, and `maxReplyDepth` also accepts
`null`. Any other value makes the provider throw, instead of falling back to a default.

```tsx
<ThreadSpoolProvider
  adapter={adapter}
  config={{ commentsPerPage: 10, replyPreviewSize: 2, maxReplyDepth: 3 }}
>
  <ThreadSpool discussionId="my-page" />
</ThreadSpoolProvider>
```

See [Pages and replies](/reference/configuration/#pages-and-replies) for each default.
To build an adapter that honours these limits, read
[Writing an adapter](/guides/writing-an-adapter/).
