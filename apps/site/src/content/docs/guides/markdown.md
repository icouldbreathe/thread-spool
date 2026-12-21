---
title: Markdown
description: Render comments with your own Markdown pipeline and sanitiser.
---

:::note
This page is a short summary while the full guide is written. The
[styling reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/styling.md#rendered-content) has the details.
:::

Thread Spool does not parse Markdown. The forms submit what the reader typed, marked
with the MIME type in `inputMimeType` (`"text/markdown"` by default). Your backend
stores that source and may send rendered HTML back as `body.rendered`.

- **Render and sanitise on your server.** The library shows `body.rendered` as HTML,
  so it must already be safe. Never trust HTML from the browser.
- **Plain text needs nothing.** Without `body.rendered`, the source is shown as plain
  text. Set `inputMimeType` to `"text/plain"` for a backend that stores only that.
- **Every element fits.** Paragraphs, lists, quotes, code, tables and images from a
  CommonMark or GFM renderer are styled to sit inside a comment.
- **Or draw it yourself.** Replace the `CommentContent` component to render the body in
  the browser; see [Customizing](/guides/configuration/#customizing).

`formHelp` adds a help button to the forms, listing the formatting your renderer
supports; see [Who can post](/guides/configuration/#who-can-post).
