---
title: Accessibility
description: What the discussion does for keyboard and assistive-technology users, and what stays with your app.
---

This page lists what the library does for keyboard and screen reader users, so you
can judge it against your own requirements. It makes no claim of conformance with any
standard, and the library has not been systematically tested with screen readers. The
contrast figures come from its browser tests. Test with your readers' assistive
technology as well.

## Regions and names

The discussion uses native elements where one fits. Where a native element would
pick up your page's own styles, it uses a role instead.

| Part               | Markup                                                                           |
| ------------------ | -------------------------------------------------------------------------------- |
| The discussion     | A `section` labelled "Comments".                                                 |
| Each comment       | An element with `role="article"`, named by the author's display name.            |
| A deleted comment  | The same, named "Deleted comment".                                               |
| Sort and pager     | An element with `role="navigation"`, labelled "Comment navigation".              |
| Each form          | A `form` labelled "Comment form", "Reply form", "Edit form" or "Delete comment". |
| The comment's time | A `time` element with a `datetime` value.                                        |

A comment is a `div` with `role="article"`, not an `<article>`. Styles you wrote for
`article` or `nav` elsewhere on your page cannot reach it by accident.

A comment's Reply, Edit and Delete buttons are described by the author's name, to
tell them apart in a list of buttons.

A signed-in mark and a profile's provider icon are images with a text label ("Signed
in", or the provider's name). Decorative icons, avatars and the thread lines are
hidden from assistive technology.

## Announcements

The discussion announces changes that have no text of their own through `status`
regions:

- While a sort or page change loads, the feed announces "Updating comments". When a
  comment or reply you posted appears, it announces "Comment posted" or "Reply
  posted".
- The loading placeholder announces "Loading comments".

Error messages use `role="alert"`, which asks screen readers to announce them when they appear. A failed form shows its message beside the form and keeps what was typed.

## Reply threads

A thread with replies shows a native `button` that opens and closes them. It
reads "View 3 replies" when closed and "Hide 3 replies" when open. It carries
`aria-expanded` for its state and `aria-controls` for the replies it controls. A
closed thread's replies are `hidden`, so they are out of the tab order.

While replies load, their container is marked `aria-busy`.

The line in the gutter beside a thread also responds to clicks. It is hidden from
assistive technology and is not focusable. The buttons do everything it does. See [Customizing](/styling/customizing/) for the line itself.

A tall comment can be cut short. Its "Show more" button has `aria-expanded="false"`
and `aria-controls`. Pressing it moves focus to the comment's text, because the
button goes away. If focus reaches a link inside the cut part some other way, the
comment opens first, so focus does not land on hidden text.

### Focus while replies load

The "Load more replies" and "Try again" buttons are marked `aria-disabled` while a
request runs, not `disabled`. A natively disabled button drops focus. These keep it,
and pressing one again does nothing.

When the request ends, the button may be replaced by another one or removed:

- If a "Load more replies" button is replaced by "Try again", or the other way round,
  focus moves to the one that took its place.
- If the last load removes the row, focus moves to the first reply that load
  showed. That reply is focusable only until focus leaves it.
- If focus was not on the button when the load started, the library does not move
  focus.

The root list behaves much the same way. A failed refresh keeps focus on its "Try
again" button, also if it fails again. A retry of a failed first load or page change
replaces the button with a placeholder. If it fails again, the new "Try again" takes
the focus the old one held, unless the reader has moved it elsewhere. A successful
root retry moves no focus.

## Sort and pages

The sort control is a native `select` labelled "Sort comments". The visible icon and
value sit under it. Keyboard use, announcements and touch behaviour are the
browser's own. In browsers that support `appearance: base-select`, the list is
drawn with the discussion's colours. Other browsers show their system list with the
same options.

The pager is made of buttons. "Previous page" and "Next page" are labelled, and the
current page has `aria-current="page"`. An arrow at the end of the list is marked
`aria-disabled`, so it keeps focus when pressed.

## Forms

Each form is named (see [Regions and names](#regions-and-names)). Its text field
has a label, hidden on the comment and reply forms and shown on the edit form. A guest name field is labelled "Name", is marked
`aria-required`, and gets `aria-invalid` when it is over its limit or rejected.
The field's error or notice is described by its status message.

**Opening.** Opening a reply form or an edit form moves focus into its text field.
The root comment form takes no focus on its own, so a page that loads with a
discussion does not jump to it.

**Keys.**

- Ctrl+Enter (Cmd+Enter on macOS) in the text field submits the form, when its
  commit button is enabled.
- Escape closes a reply or edit form only when that loses nothing: a reply with no
  text and no name, or an edit whose text is unchanged. Otherwise it does nothing,
  and the key reaches your page. Cancel closes the form and discards what it
  holds. It is disabled while a submit runs.
- Escape closes the delete confirmation unless a delete is running.

**Closing.** A form that closes is removed from the page. It does not stay behind,
hidden but focusable. Cancel, Escape, and a finished edit or reply return focus to
the Reply, Edit or Delete button that opened the form. The footer draws that button
again as a new element, and the library focuses the new one. A finished delete
places no focus, because the button may be gone. Your app decides where focus goes
then.

**Failures.** A failed submit returns focus to the text field, which lost it when
the form's controls were disabled. If the reader has moved focus elsewhere in the
meantime, it stays where they put it. A successful root comment places no focus.

**Delete.** Delete asks first. The form opens with the question "Delete this
comment?" and two buttons. Focus starts on Cancel, so the destructive button is
not the first one focused. Both buttons are disabled while the
delete runs. If it fails, focus returns to Cancel, unless the reader has moved it
elsewhere.

### Form help

With the [`formHelp` option](/reference/configuration/), a form has a help button
that opens a native `popover`. The button is named after the titles of the help it
holds, and the popover is a labelled `dialog` with the same name. Those titles are
text you supply.

- Pressing the button opens the help. Pressing it again leaves it open.
- Escape, or a press outside the help, closes it. While it is open, Escape closes
  only the help. The form stays open, and a dialog around your discussion does not
  get the key.
- The help also closes when focus leaves its form.
- Pressing the button leaves focus where it was, in the text field.
- The open help is next in the tab order after its button, so a keyboard user can
  reach it and scroll long help.
- In browsers that support interest invokers, resting a pointer on the button or
  tabbing to it opens the help, and it closes when the pointer or focus leaves.
  Other browsers open it by a press alone.

## Touch targets

Under a coarse pointer (`pointer: coarse`), the small text buttons grow taller
without changing their text. Comment footer actions, reply toggles and "Load more
replies" buttons get at least `2rem` of height. The sign-in and sign-out buttons get
at least `32px`. A fine pointer keeps the compact line.

These are the sizes the stylesheet sets. The library does not claim they meet a
target-size guideline. The pager and form buttons are not part of this
rule.

## Forced colours

Under `forced-colors: active`, the discussion keeps its shapes with system colours:

- Skeleton shapes, avatars without a picture and code blocks get an outline where a
  shadow or background drew them.
- A highlighted comment and a focused form get a `Highlight` outline.
- An invalid field gets a dashed inset outline.
- The current page and the checked sort option use `Highlight` behind
  `HighlightText`.
- Unavailable form buttons and pager arrows turn `GrayText`.

## Reduced motion

Under `prefers-reduced-motion: reduce`, the discussion suppresses:

- the form focus and expansion transitions,
- the skeleton pulse and the blink of an empty discussion,
- the highlight on a new comment, which is not drawn at all.

The loading arc is held still in its wound shape. The library leaves scrolling to
your page, so a new comment scrolls into view with whatever `scroll-behavior` you set.

Hover states change at once either way. Focus handling and form removal, described
under [Forms](#forms), are the same too.

## Contrast

The default palette, light and dark, reaches at least 4.5:1 for text, grey text,
accent and error text on the surfaces that show them: the page, forms, quiet surfaces
and the highlight on a new comment. Button labels do too.
Placeholder and disabled text are exempt. Form edges are soft by design. Under
`prefers-contrast: more` they reach 3:1.

The browser tests read the colours from the built stylesheet. They run under the
light, dark and `light dark` schemes, and under more contrast. [Theming](/styling/theming/) explains how `prefers-contrast` changes the
derived colours, and [Example palettes](/styling/palettes/) lists what is checked
for each one.

This holds for the default palette only. If you change the palette, you check the
contrast.

## Language

The interface's text is English only. That covers labels such as "Comments",
"Reply" and "Load more replies", announcements, standard error messages, the
delete question, and the times and dates under each comment. Times and dates are in
English, but follow the reader's time zone. There is no setting to translate them.

The library does not set a `lang` attribute. The English text inherits your page's
language, so on a page in another language a screen reader may read it with that
language's voice.

Some text is yours, and you can write it in the page's language:

- the labels of your [sort options](/reference/configuration/),
- the titles and text of the form help,
- an error message your adapter supplies as `userMessage`.

## Right-to-left text

Right-to-left pages are not supported. Much of the layout mirrors when your page sets
`dir="rtl"`, but it is not fully checked and may change.

## What stays with your app

- **The page's colours.** The library does not paint your page. For a custom palette,
  check contrast between its text and background yourself, including under more
  contrast and in both colour schemes if you offer them.
- **Comment content.** Rendered comment text is the HTML your backend or
  [Markdown](/guides/markdown/) setup produced. Headings, images without
  `alt` text and link names inside it are as accessible as that HTML. The library
  does not parse, sanitise or correct it.
- **Language.** The page's `lang`, and any text you write for the options above.
- **Focus after a delete.** The library places none.
- **Anything outside the discussion.** Your sign-in flow, a dialog or page that
  holds the discussion, and how Escape reaches them.
