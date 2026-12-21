---
title: API
description: What the package exports.
---

:::note
This page is a short summary while the full reference is written. The
[package delivery reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/package-delivery.md) has the details.
:::

`@icouldbreathe/thread-spool` is ESM only, typed throughout, and needs React and
React DOM 19.2 or later. It has three entry points.

## The root entry

- `ThreadSpool` and `ThreadSpoolProvider`, with their prop types. See
  [Configuration](/guides/configuration/).
- `useThreadSpoolConfig`, `useThreadSpoolAdapter` and `useThreadSpoolSession`, for
  components under a provider.
- The adapter, session, comment and viewer types, and `CommentNode`, `ReplySlice` and
  `RootPage`. See [Writing an adapter](/guides/writing-an-adapter/).
- `ThreadSpoolError` and `isThreadSpoolErrorCode`, and `normalizeThreadSpoolError` for
  turning HTTP failures into them. See [Errors](/guides/writing-an-adapter/#errors).

## `/schema`

Zod schemas for comments, drafts, pages and the viewer, `validateThreadSpoolAdapter`,
and `getCommentAffordances`, the interface's own edit and delete rules. Use it on a
server; the interface itself does not load Zod.

## `/style.css`

The complete stylesheet. Import it once. See [Theming](/styling/theming/).
