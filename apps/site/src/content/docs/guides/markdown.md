---
title: Markdown
description: Let readers format comments, with your own Markdown renderer and sanitiser.
---

Thread Spool does not parse Markdown or sanitise HTML. Your backend does that work, and
the library shows the result. This guide covers rendering on the server, styling the
output and helping writers with the syntax.

If plain text is enough, skip this guide. A backend that sends only `body.source` gets
plain comments with their line breaks kept.

## Where the work happens

[Comments and replies](/concepts/comments-and-replies/) explains the two forms of a
comment's text: `body.source` is what the writer typed, and `body.rendered` is optional
HTML that your backend makes from it.

Render and sanitise on your server, when you save the comment. Do not render in the
browser and send the HTML up: the browser belongs to the writer, so it can send
anything. Your server takes the source, makes the HTML, and stores both.

The library puts `body.rendered` on the page as HTML, as it receives it, and never
checks it. If an unsafe attribute gets through your sanitiser, such as an `onerror`
handler on an image, it runs on every reader's page. Your sanitiser must also remove
every `data-thread-*` attribute, because the thread lines find their parts by those
names.

## What readers see without `rendered`

Without `body.rendered`, the library shows `body.source.value` as plain text. It keeps
line breaks, and it shows HTML in the text as characters instead of running it. A
reader who types `**bold**` sees `**bold**`.

If `rendered` is empty or only whitespace, the library shows "This comment has no
visible content" and not the source. Do not send an empty `rendered` on purpose. Leave it
out instead, as the example below does. The
[development validator](/guides/writing-an-adapter/#checking-your-results) refuses an
empty string.

## `inputMimeType`

`inputMimeType` is the MIME type the forms put on what the writer types. The default is
`"text/markdown"`. Your adapter receives it as `draft.body.source.mimeType` when a
reader posts or edits a comment.

It does nothing else. Whatever the value, the library does not parse the text, change
the form or add help for the syntax. It only labels the draft for your backend. Set it to `"text/plain"` if your backend stores plain text and sends no
`rendered`. See [Configuration](/reference/configuration/#who-can-post).

```tsx
<ThreadSpoolProvider adapter={adapter} config={{ inputMimeType: "text/plain" }}>
  <ThreadSpool discussionId="my-page" />
</ThreadSpoolProvider>
```

The value comes from the browser, so your server must not trust it. Render a draft as
Markdown only when you recognise the type, and treat everything else as text. Never copy
a draft marked `"text/html"` into `rendered`.

## Render on your server

This example turns a draft into a `body` on the server. It uses
[markdown-it](https://github.com/markdown-it/markdown-it) to make the HTML and
[sanitize-html](https://github.com/apostrophecms/sanitize-html) to clean it:

```ts
import MarkdownIt from "markdown-it";
import sanitizeHtml from "sanitize-html";

// Raw HTML in the source is escaped, not passed through.
const md = new MarkdownIt({ html: false, linkify: true });

// Only these tags, attributes and link schemes survive. Everything else is
// dropped, including every data-* attribute.
const policy: sanitizeHtml.IOptions = {
  allowedTags: [
    "p",
    "br",
    "hr",
    "strong",
    "em",
    "s",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "a",
    "img",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
  ],
  allowedAttributes: {
    a: ["href", "title"],
    img: ["src", "alt", "title"],
  },
  allowedSchemes: ["http", "https", "mailto"],
};

type Source = { value: string; mimeType: string };

export function toBody(source: Source) {
  // Only Markdown is rendered. Any other type is kept as text.
  if (source.mimeType !== "text/markdown") return { source };

  const html = sanitizeHtml(md.render(source.value), policy);
  // Nothing left to show, so readers get the source as text.
  if (!html.trim()) return { source };

  return { source, rendered: { value: html, mimeType: "text/html" } };
}
```

Call `toBody(draft.body.source)` wherever your backend saves a comment, on create and
on update, and store the result. Your adapter then returns it as the comment's `body`.
[Writing an adapter](/guides/writing-an-adapter/) shows where that fits.

Three things to know:

- **Two layers.** `html: false` limits what the renderer produces. The sanitiser checks
  what it did produce. Keep both, and keep the allow-list short. This list leaves out
  `script`, `style`, `iframe`, forms and event handlers. Keep both packages up to date,
  because the result is only as safe as they are.
- **Stored HTML does not change.** If you change the allowed tags later, comments you
  already saved keep their old output. Render them again, or render on read.
- **Some comments render to nothing.** A comment that is only a link definition, such as
  `[a]: https://example.com`, makes no HTML. The example then leaves `rendered` out, so
  readers see what was typed.

The repository's mock adapter renders Markdown in a similar way; see
[markdown.ts](https://github.com/icouldbreathe/thread-spool/blob/main/packages/mock-adapter/src/markdown.ts).
It uses markdown-it with `html: false` and no sanitiser, and says so itself: it
stands in for a backend and is not safe for real user content. The Supabase example
sends no `rendered` at all, so its comments stay plain text.

## Which elements are styled

The stylesheet already styles the common elements that a Markdown renderer produces.

- Paragraphs, lists, quotes, code blocks and tables sit the same small distance apart.
  A task-list item shows its checkbox in place of the bullet.
- Headings `h1` to `h6` all use the comment's own text size, in bold. A comment is not
  a document, so the levels are not told apart by size.
- Links are underlined in the accent colour.
- Inline code and code blocks sit on the quiet surface colour. A code block scrolls
  sideways when a line is too long.
- A table scrolls sideways inside the comment instead of widening it, and its header
  row has the quiet surface colour.
- Images fit the width of the comment and keep their proportions.
- Quotes get a bar, and horizontal rules get a line, in the theme's quiet colours.

Elements outside this list, such as `em` and `s`, keep the browser's default look. To
change any of it, for example to enlarge headings, see
[Customizing](/styling/customizing/). Your sanitiser decides which elements can appear,
so styling one does not allow it.

## Draw the body yourself

To render in the browser, replace `CommentContent`. The library calls it for every
comment body, with the `comment` and a `className`. It does not call it for a deleted
comment, which has no body.

This version ignores `rendered` and draws the source with
[react-markdown](https://github.com/remarkjs/react-markdown) and
[remark-gfm](https://github.com/remarkjs/remark-gfm):

```tsx
import "@icouldbreathe/thread-spool/style.css";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  ThreadSpool,
  ThreadSpoolProvider,
  type CommentContentProps,
} from "@icouldbreathe/thread-spool";
import { adapter } from "./adapter";

function MarkdownContent({ comment, className }: CommentContentProps) {
  const { value, mimeType } = comment.body.source;

  // Anything that is not Markdown is shown as the text it is.
  if (mimeType !== "text/markdown") {
    return (
      <div className={className} style={{ whiteSpace: "pre-wrap" }}>
        {value}
      </div>
    );
  }

  return (
    <div className={className}>
      <Markdown remarkPlugins={[remarkGfm]}>{value}</Markdown>
    </div>
  );
}

// Defined once, outside the component, so it keeps the same identity on every render.
const components = { CommentContent: MarkdownContent };

export function Comments() {
  return (
    <ThreadSpoolProvider adapter={adapter}>
      <ThreadSpool discussionId="my-page" components={components} />
    </ThreadSpoolProvider>
  );
}
```

Pass `className` to your outer element. It carries the prose styles.

Three things come with this choice:

- **Sanitising is still your job.** react-markdown builds React elements and does not
  insert HTML. By default it shows raw HTML in the source as text and drops unsafe link
  schemes, so this example adds no sanitiser. Read its own security notes before you add
  plugins. A library that returns an HTML
  string does need one. Sanitise that string with the same allow-list rules as above,
  including removing `data-thread-*` attributes, before you pass it to
  `dangerouslySetInnerHTML`.
- **The browser does the work.** Every reader's browser parses every comment.
- **`rendered` goes unused.** Your backend does not need to send it. This component
  reads only the source.

## Help for writers

`formHelp` adds a "?" button to the composer, reply and edit forms. The button opens
help that you write, so readers can see which syntax your comments support. The default
is `null`, which shows no button.

```tsx
const config = {
  formHelp: {
    information: {
      title: "Discussion rules",
      body: "Be kind.\nStay on topic.",
    },
    formatting: {
      title: "Formatting",
      formats: [
        { label: "Bold", syntax: "**text**" },
        { label: "Italic", syntax: "_text_" },
        { label: "Link", syntax: "[text](https://example.com)" },
        { label: "Code", syntax: "`code`" },
        { label: "Quote", syntax: "> text" },
        { label: "List", syntax: "- item" },
      ],
    },
  },
};
```

Give `information`, `formatting` or both. Each needs its `title`. In `information.body`,
line breaks are kept and a blank line starts a new paragraph. Each format has a `label`
and the `syntax` the writer types.

The library supplies no wording and does not check the list against your renderer.
Only you know what the renderer supports. List only syntax that your pipeline renders
and your sanitiser lets through. If your sanitiser drops images, leave images out of
the list.

## Next

- [Configuration](/reference/configuration/): every option, with its default
- [Writing an adapter](/guides/writing-an-adapter/): where `body` is built and returned
- [Customizing](/styling/customizing/): change how rendered content looks
