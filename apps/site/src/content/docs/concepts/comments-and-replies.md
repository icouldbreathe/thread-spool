---
title: Discussions and replies
description: How comments, replies, pages and sorting behave.
sidebar:
  order: 1
---

:::note
This page is a short summary while the full guide is written. The
[comment model reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/comment-model.md#bounded-collections-and-navigation)
has the details.
:::

A discussion is a numbered list of top-level comments, a page at a time, with replies
nested under them. Nothing loads the whole thread at once: each read asks your adapter
for a bounded slice.

- **Pages:** `commentsPerPage` top-level comments per page, with a pager below.
- **Reply previews:** each top-level comment arrives with its first `replyPreviewSize`
  replies. Opening the rest fetches `replyFetchSize` at a time and shows
  `replyRevealIncrement` per press of Load more replies.
- **Nesting:** `maxReplyDepth` limits how deep replies go, and `maxIndentationDepth`
  how far they indent.
- **Sorting:** readers choose from your `sortOptions`, newest first by default. Each
  order reaches your adapter as `sortBy`.
- **Long comments:** a tall comment is cut short behind Show more.
- **Deleted comments:** one that still has replies leaves a placeholder, so its
  replies keep their place.

The options are listed under [Pages and replies](/guides/configuration/#pages-and-replies).
