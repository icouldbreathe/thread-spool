---
title: Customizing
description: Add your own classes, replace parts, and adjust layout.
---

:::caution[Work in progress]
This page is a work in progress.

To do: check the `maxIndentationDepth` levels and the sign-in button style in a browser.
:::

[Theming](/styling/theming/) changes colours. This guide covers the rest: your own
classes, your own components, avatars, layout, thread lines and the look of comment
text. Each section stands alone, so read only the ones you need.

The ground rules are the same as in Theming. Import the stylesheet once. Your own CSS
beats the library's without `!important`, whatever order the stylesheets load in,
unless you put it inside a cascade layer.

## Add your own classes

`classNames` adds your classes to four parts of the discussion. It is a prop of `ThreadSpool`, and works the same with or without a
surrounding `ThreadSpoolProvider`.

| Slot      | Where the class goes                                           | Class the library already adds |
| --------- | -------------------------------------------------------------- | ------------------------------ |
| `root`    | The element that holds the whole discussion.                   | `thread-spool-root`            |
| `comment` | Each comment card. A deleted comment's placeholder is one too. | `thread-spool-comment`         |
| `form`    | Each form: the composer, and the reply, edit and delete forms. | `thread-spool-form`            |
| `reply`   | Each reply in a thread, but not the top-level comments.        | `thread-spool-reply`           |

Your class sits beside the library's, so nothing is lost. Any class name works,
including utility classes from a framework.

```tsx
import "@icouldbreathe/thread-spool/style.css";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";
import { adapter } from "./adapter";

export function Comments() {
  return (
    <ThreadSpoolProvider adapter={adapter}>
      <ThreadSpool
        discussionId="my-page"
        classNames={{
          root: "my-comments",
          comment: "my-comment",
          form: "my-form",
          reply: "my-reply",
        }}
      />
    </ThreadSpoolProvider>
  );
}
```

```css
/* Keep the discussion to a readable width and centre it. */
.my-comments {
  max-width: 44rem;
  margin-inline: auto;
}

/* Leave room for a sticky header when a new comment scrolls into view. */
.my-comment {
  scroll-margin-block-start: 4rem;
}
```

You can also select the built-in classes directly.
`.thread-spool-root`, `.thread-spool-comment`, `.thread-spool-form`,
`.thread-spool-reply`, `.thread-spool-avatar` and `.thread-spool-prose` are stable.
So is the `data-depth` attribute on each thread item. It is `0` for a top-level
comment, `1` for a reply to it, and so on. Select it on the item, as `li[data-depth]`,
because a rendered comment can carry attributes of its own.

To give one discussion its own theme, put the palette in a class and pass it as
`classNames.root`. [Theming](/styling/theming/) shows how.

The generated class names, the private `--_thread-spool-*` properties and the
`data-thread-*` attributes are internal. They can change in any release, so do not
select them.

## Replace parts of the discussion

`components` replaces two pieces with your own React components. Like `classNames`, it
is a prop of `ThreadSpool`.

| Component        | What it draws          | Props                   |
| ---------------- | ---------------------- | ----------------------- |
| `CommentContent` | The body of a comment. | `comment`, `className`  |
| `SignInPrompt`   | The sign-in block.     | `onSignIn`, `className` |

The library gives each one a `className`. Put it on your outermost element. It
carries the library's styles for that part, so leaving it off loses them.

### Draw the comment body

The library calls `CommentContent` for each comment body it shows. It does not call
it for a deleted comment, or while the comment is being edited. Your component owns
the body. It chooses what to show from `comment.body.source` and
`comment.body.rendered`, and it must pass `className` to the element that holds the
text. That class is `thread-spool-prose`, plus the library's prose styles for lists,
quotes and code.

[Markdown](/guides/markdown/) has a full, runnable example that draws the source with
react-markdown. Start there. If your component sets HTML itself, sanitise it first
and remove any `data-thread-*` attribute.

In most browsers, a thread clips what is drawn outside it. If your component opens a
menu or an enlarged picture, use a native `popover`, a modal `dialog` or a portal, so
that it is not cut off.

### Draw the sign-in prompt

The library shows `SignInPrompt` when the viewer is signed out and the session
supplies `onSignIn`. Without `onSignIn` there is nothing to call, so nothing is shown.
Your component receives that callback.

```tsx
import {
  ThreadSpool,
  ThreadSpoolProvider,
  type SignInPromptProps,
  type ThreadSpoolSession,
} from "@icouldbreathe/thread-spool";
import { adapter } from "./adapter";

function SignInPrompt({ onSignIn, className }: SignInPromptProps) {
  return (
    <div className={className}>
      <button type="button" onClick={() => void onSignIn()}>
        Sign in with GitHub to comment
      </button>
    </div>
  );
}

// Defined once, outside the component, so it keeps the same identity on every render.
const components = { SignInPrompt };

export function Comments({ session }: { session: ThreadSpoolSession }) {
  return (
    <ThreadSpoolProvider adapter={adapter} session={session}>
      <ThreadSpool discussionId="my-page" components={components} />
    </ThreadSpoolProvider>
  );
}
```

`session` is the object described in
[Writing an adapter](/guides/writing-an-adapter/#the-session). The default prompt is a
link-styled "Sign in" button. A `button` inside your element gets the same look
through `className`.

Define `components` outside your component, or memoise it. A component made inline is
a new type on every render, so React discards its state and its DOM each time.

You can pass `CommentContent` and `SignInPrompt` in the same object. The package
exports their prop types as `CommentContentProps` and `SignInPromptProps`.

## Avatars

You cannot replace the avatar with a component. You choose pictures through your data
and two default URLs, and you shape the box with CSS.

### Where pictures come from

- `author.avatarUrl` on each comment, for signed-in and guest authors. Your adapter
  returns it from `getRoots` and `getReplies`, replies inside replies included.
- `session.user.avatarUrl` for the viewer, shown in the form's session strip. The
  adapter does not supply it. Build it by the same rule as that person's comments.

[Authors and permissions](/concepts/authors-and-permissions/) explains both.

An avatar shows, in this order:

1. The person's own picture.
2. The configured default for their kind.
3. The library's own drawing.

A picture that fails to load counts as missing, so the next step takes over.

### Set default pictures

```tsx
<ThreadSpoolProvider
  adapter={adapter}
  config={{
    defaultAuthenticatedAvatarUrl: "/avatars/member.png",
    defaultGuestAvatarUrl: "/avatars/guest.png",
  }}
>
  <ThreadSpool discussionId="my-page" />
</ThreadSpoolProvider>
```

`defaultAuthenticatedAvatarUrl` covers signed-in authors and the signed-in viewer.
`defaultGuestAvatarUrl` covers guest authors. Both default to `null`. Each is one
URL shared by everyone it covers. The form shows no avatar for a guest viewer.

A picture hosted on another site makes each reader's browser contact that site.
Guests cannot upload a picture, and the library cannot tell them apart. If you want
different pictures for guests, build the URL yourself on the server, from something
such as the comment ID. Never put a session identifier in a picture URL.

### What the library draws without a picture

A signed-in person gets the first character of their display name. A guest gets a
person's silhouette. Both sit on a soft tint. For signed-in people, the tint is one
of six shades, picked from the account `id`: the accent colour, or its hue turned
by 22, 44 or 66 degrees. The same account gets the same shade everywhere.
Guests, and everyone in a browser without relative colour syntax, get the plain accent.

The tint follows `--thread-spool-accent`, so a [palette](/styling/theming/) changes it.
The initial and the silhouette are not supported styling hooks. To change them,
supply pictures.

### Size and shape

Two properties set the box:

```css
.thread-spool-root {
  --thread-spool-avatar-radius: 50%; /* a circle; the default is 30% */
  --thread-spool-avatar-size: 40px; /* default 32px */
}
```

`--thread-spool-avatar-size` is supported from `20px` to `48px`. It is also the width
of the gutter, so the thread lines, their branches and the column the comments sit in
all follow it. It is the one spacing value that is public. The gaps around it are
fixed.

`.thread-spool-avatar` is the box around a comment's avatar. The thread line starts
there. Set its size with the property above, not with `width` or `height`, so the
lines still meet it.

## Layout

The discussion adds no margin or padding of its own, and it paints no background. Your
page owns the space around it and the colour behind it.

### Width

The discussion fills the width its container gives it. To limit it, wrap it in a box,
or set a width with `classNames.root`, as in the first example above. Two more things
depend on width:

- **A shrink-to-fit container.** The discussion has no width of its own to offer, so
  inside a container that sizes itself to its content, such as a flex item, it asks
  for `26rem`. To make it fill a column, give the column a width.
- **`--thread-spool-content-width`.** Comment text and the inline reply, edit and
  delete forms grow only this wide. The default is `66ch`. The composer and the page
  navigation always span the whole discussion.

```css
.thread-spool-root {
  --thread-spool-content-width: 80ch; /* a wider text column */
}
```

Use `none` to remove the limit, so text fills the discussion. A `ch` value counts
characters at the comment text's size.

### Narrow containers

The layout supports containers from `200px` wide. Narrower containers are not
supported: the library neither scales the discussion down nor blocks it. The layout
follows the width of its container, not the window, so a narrow sidebar changes it as
a small screen would.

As the container narrows, these changes happen without any setup:

- Under `20rem`, the text steps down a size.
- Footer actions move together onto one line under the time, and form buttons wrap.
- The session strip shows only the viewer's name, or "Guest".
- Page navigation swaps numbered pages for a counter.
- Replies stop indenting once another level would leave comment text under `10rem`.
  With the defaults, a 16px root font and a `maxIndentationDepth` of 3, this starts
  below `320px`. A larger depth reaches it in wider containers, deeper in a thread.

To test these changes, narrow the container, not only the window. The
[styling reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/styling.md#narrow-containers)
lists the main breakpoints.

### Indentation

Replies step in once per level, up to `maxIndentationDepth`. It is a provider option,
and it counts levels of replies. A top-level comment is level 0 and its replies are
level 1. The default is `3`, so levels 1, 2 and 3 each step in. Replies deeper than
that stop stepping in and draw no thread line.

```tsx
<ThreadSpoolProvider adapter={adapter} config={{ maxIndentationDepth: 1 }}>
  <ThreadSpool discussionId="my-page" />
</ThreadSpoolProvider>
```

With `1`, only direct replies step in. With `0`, nothing steps in, and no thread
lines are drawn. It must be a whole number of `0` or more. The provider throws on
anything else.

This option changes only how the page looks. The separate `maxReplyDepth` option
limits how deep a thread can go. See
[Configuration](/reference/configuration/).

Do not add your own padding or margin to thread items to change the indentation. The
lines are drawn from fixed geometry and do not measure the boxes around them, so
they may stop meeting the comments. Change `--thread-spool-avatar-size` or
`maxIndentationDepth` instead.

## Thread lines

The lines that join a comment to its replies are drawn in CSS. Four properties set
their look:

| Property                            | What it sets                | Default                                      |
| ----------------------------------- | --------------------------- | -------------------------------------------- |
| `--thread-spool-thread-line`        | The colour of the lines.    | A quiet mix of the foreground and background |
| `--thread-spool-thread-line-active` | The colour while hovered.   | The accent colour                            |
| `--thread-spool-thread-line-width`  | The thickness of the lines. | `2px`                                        |
| `--thread-spool-thread-line-radius` | How round the corners are.  | `10px`                                       |

```css
.thread-spool-root {
  --thread-spool-thread-line: color-mix(
    in srgb,
    var(--thread-spool-foreground) 30%,
    var(--thread-spool-background)
  );
  --thread-spool-thread-line-active: #d97706;
  --thread-spool-thread-line-width: 3px;
  --thread-spool-thread-line-radius: 16px;
}
```

Notes on the colours and shape:

- **Lines are opaque.** The library ignores any transparency in the two colours, so
  `rgb(0 0 0 / 20%)` draws as solid black. For a pale line, pass a colour that is
  already pale, such as the `color-mix()` above, which mixes into the background.
- **Use whole pixels for the width.** The browser rounds each border to the device
  pixel grid, so on a standard-density screen `1.5px` draws as `1px`.
- **The bend has a limit.** A corner can be no rounder than the branch it is on. A
  very large radius gives the roundest corner that fits.
- **The default colour follows the theme.** `--thread-spool-contrast` makes the default
  line stronger or softer, along with borders and quote bars. See
  [Theming](/styling/theming/).

The lines are also a control. Hover the gutter beside a thread to light the whole thread
in the hover colour. Click it to open or close the replies, or to load
more of them (or retry a failed load) when that is what the thread offers. Keyboard
users use the real "replies" and "load more" buttons, so nothing depends on the line.

To remove the lines, set `maxIndentationDepth` to `0` (see
[Indentation](#indentation)). That also removes the indentation. The documented
properties include none that hides only the lines.

## Restyle the comment content

The text of a comment sits in an element with the class `.thread-spool-prose`. It holds
the HTML your backend rendered, or the source text. The library styles the elements a
Markdown renderer produces, and [Markdown](/guides/markdown/) lists them. To change
one, write a rule under `.thread-spool-prose` in your own CSS.

Headings are the usual change. They all use the comment's text size in bold, so a
reader cannot tell the levels apart. This gives them back some size:

```css
.thread-spool-prose h1 {
  font-size: 1.35em;
}

.thread-spool-prose h2 {
  font-size: 1.2em;
}

.thread-spool-prose h3 {
  font-size: 1.1em;
}
```

Your CSS is not in a layer, so these rules win over the library's, and a short
selector is enough.

Tables are another. A table scrolls sideways inside the comment, and its header row
already has the muted surface. This adds a border around every cell, in the theme's
border colour:

```css
.thread-spool-prose th,
.thread-spool-prose td {
  border: 1px solid var(--thread-spool-border);
}
```

Use the theme's properties, such as `--thread-spool-border`, so your rules follow a
palette change and both the light and dark sides.

Two more things to know:

- **Elements the library does not style.** Elements such as `em` and `s` keep the
  browser's own look. Add a rule for them if you want one.
- **Padding on the prose element.** The room above a comment's text is padding on
  `.thread-spool-prose` itself. A rule that sets its padding replaces that room, so
  set `padding-block-start` yourself if you want to keep it.

Styling an element does not allow it. Your sanitiser decides which elements can appear.

## Next

- [Theming](/styling/theming/): colours, light and dark
- [Example palettes](/styling/palettes/): ready-made colour blocks
- [CSS properties](/reference/css-properties/): every `--thread-spool-*` property
- [Configuration](/reference/configuration/): every option, with its default
- [Markdown](/guides/markdown/): render and sanitise comment text
