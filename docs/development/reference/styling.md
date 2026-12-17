---
title: Styling and customization
type: reference
---

# Styling and customization

This reference describes the complete stylesheet and supported presentation customization.
Use the [styling guide](../guides/styling-guide.md) to author internal CSS and
[rendering](rendering.md#ids-and-accessibility) for ID lifecycle.
[ADR-0023](../decisions/0023-theme-tokens-colour-schemes-and-avatar-shades.md) records the choices.

## Key source modules

- [Stylesheet entry](../../../packages/thread-spool/src/react/ui/styles.css), [layers](../../../packages/thread-spool/src/react/ui/styles/layers.css), [theme](../../../packages/thread-spool/src/react/ui/styles/theme.css) and [baseline](../../../packages/thread-spool/src/react/ui/styles/base.css): scoping, defaults and precedence.
- [Presentation types](../../../packages/thread-spool/src/react/ui/types.ts), [context](../../../packages/thread-spool/src/react/ui/context/PresentationContext.tsx) and [exports](../../../packages/thread-spool/src/index.ts): customization API.
- [Discussion assembly](../../../packages/thread-spool/src/react/ui/discussion/Discussion.tsx), [card](../../../packages/thread-spool/src/react/ui/comments/card/CommentCard.tsx), [reply list](../../../packages/thread-spool/src/react/ui/comments/thread/Replies.tsx), [root comment form](../../../packages/thread-spool/src/react/ui/forms/create/RootCommentForm.tsx), [root comment view](../../../packages/thread-spool/src/react/ui/forms/create/RootCommentFormView.tsx), [reply form](../../../packages/thread-spool/src/react/ui/forms/create/ReplyForm.tsx), [reply view](../../../packages/thread-spool/src/react/ui/forms/create/ReplyFormView.tsx), [edit form](../../../packages/thread-spool/src/react/ui/forms/edit/EditForm.tsx) and [edit view](../../../packages/thread-spool/src/react/ui/forms/edit/EditFormView.tsx): hook and class forwarding.
- [Avatar](../../../packages/thread-spool/src/react/ui/primitives/PersonAvatar.tsx): supplied and default pictures.
- [Button](../../../packages/thread-spool/src/react/ui/primitives/Button.tsx): the box and colours shared by form and retry buttons.
- [Content](../../../packages/thread-spool/src/react/ui/comments/card/DefaultCommentContent.tsx), [auth controls](../../../packages/thread-spool/src/react/ui/session/SessionControls.tsx) and [sign-in prompt](../../../packages/thread-spool/src/react/ui/session/DefaultSignInPrompt.tsx): replacement ownership.
- [Theme](../../../packages/thread-spool/src/react/ui/styles/theme.css), [card CSS](../../../packages/thread-spool/src/react/ui/comments/card/card.module.css) and [thread CSS](../../../packages/thread-spool/src/react/ui/comments/thread/thread.module.css): shared grid tracks, avatar slots and CSS-drawn lines.
- [Thread-line browser checks](../../../apps/consumer/tests/browser/thread-lines.spec.ts): branch endpoints, last endpoint, corridors, hover, RTL, token overrides and the indentation cap.
- [Prose CSS](../../../packages/thread-spool/src/react/ui/comments/card/prose.module.css), [root CSS](../../../packages/thread-spool/src/react/ui/discussion/Discussion.module.css), [session CSS](../../../packages/thread-spool/src/react/ui/session/session.module.css), [primitives CSS](../../../packages/thread-spool/src/react/ui/primitives/primitives.module.css), [loading CSS](../../../packages/thread-spool/src/react/ui/comments/comments.module.css) and [navigation](../../../packages/thread-spool/src/react/ui/navigation/FeedNavigation.tsx): layout/motion.
- [Styling contract checks](../../../packages/thread-spool/test/styling-contract.test.tsx): class forwarding and replacement-component props in both provider modes.
- [Browser checks](../../../apps/consumer/tests/browser/discussion.spec.ts): root theme variables, responsive layout and reduced motion using built exports.
- [Contrast checks](../../../apps/consumer/tests/browser/contrast.spec.ts): the default palette's contrast targets under each colour scheme and under more contrast, and the text of each [example palette](../../../apps/site/src/content/docs/styling/palettes.md).

## Stylesheet and cascade

Import `@icouldbreathe/thread-spool/style.css` once in the host. It contains
all default layout, component states, rendered-content typography and motion.
Consumers need no Tailwind, host reset or CSS Modules tooling. Generated module
names and private `--_thread-spool-*` variables are not supported host APIs.

Styles are scoped to `.thread-spool-root`.
Cascade layers are ordered `thread-spool.theme`, `thread-spool.base`,
`thread-spool.components`. Theme supplies defaults, base supplies scoped sizing,
control inheritance and intentional element resets, and components supplies
component/prose/feedback/motion rules. There is no global reset or blanket
`all: unset`. Shared layer declarations make module evaluation order irrelevant
to layer precedence.

Normal unlayered host CSS overrides layered package declarations without
`!important`, regardless of stylesheet load order. Hosts using layers place
their override layer after the package layers. Class string order does not
determine cascade precedence.

## Theme and customization

The public theme inputs are root-local. Four colours make a palette:

```css
--thread-spool-background
--thread-spool-foreground
--thread-spool-accent
--thread-spool-error
```

Everything else is derived from them. Three derived colours can still be set
directly:

```css
--thread-spool-muted      /* quiet surfaces: the sort button, code, the session strip */
--thread-spool-border     /* outlines */
--thread-spool-secondary  /* grey text */
```

### Light and dark

The default palette has a light and a dark side. The standard `color-scheme`
property on the root or an ancestor picks one: `dark` for the dark side,
`light dark` to follow the reader's system, and light otherwise. A dark page needs
no other configuration.

| Palette input | Light     | Dark      |
| ------------- | --------- | --------- |
| background    | `#ffffff` | `#222222` |
| foreground    | `#0b0d10` | `#ebebeb` |
| accent        | `#0969da` | `#58a6ff` |
| error         | `#d93036` | `#ff8f8a` |

The root has no outer margin or padding: the host owns the space around the discussion.
The section does not paint the page, so the host page shows behind it. A host that
declares a dark scheme but paints its page light gets the dark palette on it.

A host's own dark palette sets `color-scheme: dark` too. That gives it dark
scrollbars and controls, and picks the library's dark derivations: slightly
stronger muted surfaces and borders, a faint tint on forms, slightly lighter form
lines, and a slightly stronger form shadow, since a dark page gives a shadow
little to show against. A palette value the host sets applies under both schemes, so set
background and foreground together, and use `light-dark()` for a value that
should differ between them. [Example palettes](../../../apps/site/src/content/docs/styling/palettes.md) are ready
to copy.

```css
.my-dark-theme {
  --thread-spool-background: #0b1220;
  --thread-spool-foreground: #e2e8f0;
  --thread-spool-accent: #4493f8;
  --thread-spool-error: #fda4af;
  color-scheme: dark;
}
```

One number tunes how strongly the derived quiet colours stand apart from the
background: muted surfaces, borders, form lines, thread lines and quote bars.

```css
.thread-spool-root {
  --thread-spool-contrast: 1.25; /* default 1; 0.75 is softer */
}
```

Above 1, grey text also strengthens towards the main text, reaching 85% of it at 2. Below 1 text keeps its default, so a softer setting never costs readability.
Accent and error colours are not scaled, and a muted, border or grey text colour
set directly is used as given. Values are clamped between 0 and 4. A palette whose main text is
itself soft against its background may need a higher setting, or its own grey text
colour, to keep grey text readable.

A reader whose system asks for more contrast (`prefers-contrast: more`) gets at
least 2, whatever the host set, so stronger grey text too, and outlines drawn at
45% of the foreground, which reaches about 3:1 against the background for most
palettes. A palette whose foreground is itself weak reaches less. Muted surfaces
stay at the host's setting, so the text on them loses no contrast. A border or
grey text colour the host sets directly is still used as given.

The default palette, light and dark, reaches at least 4.5:1 for text, grey text,
accent and error text on the page, form and muted surfaces, and for button labels;
placeholder and disabled text are exempt. Form edges are soft by design and reach
3:1 under more contrast. Contrast in a host's own palette is the host's to check.

The calculated colours are plain mixes of the foreground into the background.
They are serviceable for a palette of any hue rather than tuned to each one: a
very dark page gets fainter surfaces, and a tinted page greyer lines. Override
whichever looks wrong. On a light page forms are painted a shade lighter than the
background, which a pure white page cannot show; browsers without relative colour
syntax keep light forms on the page colour.

Browsers without `light-dark()` show the light default and keep the light
derivations under any scheme.
Hosts wanting other colours for individual parts override them in their own CSS.

`--thread-spool-border` colours outlines only: the composer and form edges, the
dividers inside them, secondary buttons and the sort list. The default design is an
outlined one, and is tuned and tested as such. Setting the border to `transparent`
removes the outlines, but the forms keep the structure those outlines hold
together: a session strip, dividers and a button bar. A borderless or filled look
is a different design, and belongs to the host's own stylesheet; the internal parts
it would restyle are not supported customization hooks.

Thread lines, quote bars, horizontal rules, the loading skeleton and link
underlines carry meaning, so they do not follow it. They mix a little of the
foreground into the background.

Thread-line appearance adds four public inputs — colour, hover colour, width
and bend of the CSS-drawn connections:

```css
--thread-spool-thread-line
--thread-spool-thread-line-active
--thread-spool-thread-line-width
--thread-spool-thread-line-radius
```

The two line colours are drawn opaque: any alpha in them is ignored.

Three inputs set shape and size:

```css
--thread-spool-avatar-radius
--thread-spool-avatar-size
--thread-spool-content-width
```

`--thread-spool-avatar-size` (default `32px`, supported from `20px` to `48px`) is
the avatar's side and also the gutter, so the thread lines, their branches and
the comment column follow it. It is the one spacing value that is public: the gaps
and spaces around it are fixed.

`--thread-spool-content-width` (default `66ch`) is the widest that comment text and
the inline reply, edit and delete forms grow; narrower columns are still filled. A
`ch` value counts characters at the comment text's size, which those forms share.
The composer and navigation always span the discussion. Use `none` to remove the
limit.

These are theme inputs, not the entire internal design vocabulary. Private
`--_thread-spool-*` variables express semantic roles such as subtle surfaces, focus rings, disabled controls, and thread-line geometry, as well as
shared spacing, type, radius, and motion values. Derived colors and variables are declared on the root so they resolve
separately for each instance. Internal variables and selectors are not
supported host customization APIs.

Stable hooks are `.thread-spool-root`, `.thread-spool-comment`,
`.thread-spool-avatar`, `.thread-spool-form`, `.thread-spool-reply`, and
`.thread-spool-prose` hooks. `.thread-spool-avatar` is the box around a comment's
avatar: its side is `--thread-spool-avatar-size`, and it is where the stem
starts.

Each thread item, a root or a reply, also carries `data-depth`, its nesting level:
`0` for a root, `1` for a reply to it, and so on. It is a supported hook, for
example `li[data-depth="0"]` to style roots apart; select it on the item, as
`li[data-depth]`, since a rendered comment body can carry attributes of its own.
Targeted customization types are:

```ts
type ThreadSpoolClassNames = {
  root?: string;
  comment?: string;
  form?: string;
  reply?: string;
};

type ThreadSpoolComponents = {
  CommentContent?: React.ComponentType<CommentContentProps>;
  SignInPrompt?: React.ComponentType<SignInPromptProps>;
};
```

`classNames` and `components` are props on `ThreadSpool`, available in both its
self-contained and surrounding-provider modes. Their types and
context belong to the presentation layer; they do not extend the React-free
`ThreadSpoolConfig` or client provider. Custom classes supplement package classes.
Overrides receive the relevant data/callback and package class name.

`classNames.form` targets each actual create/edit/reply `<form>`, not a wrapper
or sign-in block; `classNames.reply` targets each reply `<li>`. `CommentContent`
owns the body element with the composed prose class; `SignInPrompt` owns the
complete sign-in block. Replacements must forward their provided class string and
preserve relevant callbacks and semantics.

## Avatars

Avatars cannot be replaced with a component. Hosts choose pictures through data
and two default URLs (see [integration](integration.md#avatars)); the
`avatar-radius` input and the `.thread-spool-avatar` hook shape the box.

Without a working picture, a signed-in person gets the first character of their
display name and a guest gets a person's silhouette. Both sit on a soft tint, a
little stronger on a dark page. A signed-in person's account `id` picks one of six
shades: the accent, or its hue turned by 22, 44 or 66 degrees at the same
lightness. The same account takes the same shade everywhere, whatever its name,
and different accounts can share one. Guests take the plain accent, as does
everyone in a browser without relative colour. The composer's session strip draws a
signed-in viewer the same way, at a smaller size, with the id from the
viewer, and no avatar for a guest. Until the viewer arrives, or if it fails, the
viewer's initial is on the plain accent. A deleted comment keeps an
empty tile with a dashed outline. An empty discussion shows a small face on the
plain accent tint where the first avatar will sit.

## Layout

Each instance derives its private theme variables at the root, so differently
themed discussions remain independent. The CSS thread lines are drawn inside the
thread, not in a package-owned overlay.

CSS handles static layout, visual states and container-responsive adaptation.
Static avatar, indentation, row and line geometry lives in the root
[theme](../../../packages/thread-spool/src/react/ui/styles/theme.css); there are
no inline geometry variables shared with JavaScript. Long names and URLs wrap,
code blocks and tables scroll locally, and narrow containers do not depend on a viewport
breakpoint or hiding overflow to conceal defects.

On the first load the feed draws a
[skeleton](../../../packages/thread-spool/src/react/ui/comments/CommentsLoading.tsx)
of up to three comment cards, never more than a page holds. Its
[rows](../../../packages/thread-spool/src/react/ui/comments/card/CardSkeleton.tsx)
use the card's own classes, so spacing, type and narrow layout follow the card;
the elements themselves are kept in step by hand. With more than one sort order,
a block stands where the sort button will, so the first row starts where the
first comment will. The skeleton draws no pager, which depends on the first read;
with a single sort order, a pager that then appears moves the comments down.

A comment's text stands further from its header than from its footer, which
belongs to it. The room over the text is padding that comes with the class on the
`.thread-spool-prose` element, so a host rule that sets its padding replaces it. A
header with only a name ends where the name does, so the text follows it as
closely as it follows a profile or tag; the avatar reaches a little further down, into the
empty gutter.

### Narrow containers

The layout is supported in containers from 200px wide. Narrower containers are
unsupported, and the library neither scales the discussion down nor enforces
that width. Parts keep wrapping to about 130px; below that, inline form buttons
start to clip. Pointer targets and the text typed into fields keep their size.
Other text and layout adapt:

- Under 20rem the discussion's text steps down: comment text from 16px to 14px,
  names from 15px to 14px, other interface text from 14px to 13px, code from 13px
  to 12px and small print from 12px to 11px, at a 16px root font.
- Replies stop indenting where another level would leave comment text under
  10rem: a replies list narrower than 15rem draws no lines or corridors, its rows
  give up their gutter, and the card above it drops its stem. With the default
  geometry, a 16px root font and the default `maxIndentationDepth`, this starts
  below 320px. A higher cap reaches it in wider containers, deep enough in a
  thread. The width is fixed, so overriding the avatar size or gap changes how
  much room it leaves for text.
- A comment card under 19rem wide puts its footer actions together on a line
  under the time. Under 11.5rem, where they wrap among themselves, the dots
  between them go. The loading skeleton's rows are cards in this respect too.
- In a form bar under 26rem wide the buttons share its width, below any count
  or message, with as much room above and below them as at the sides. A failure
  shows on a tinted strip across the form. A help button sits beside the
  buttons, and they stack sooner to make room.
- Form buttons wrap. A composer placeholder that wraps makes the resting field
  taller, where the browser can size a textarea to its content.
- A session strip with under 16rem inside it shows only the viewer's name, or
  "Guest"; assistive technology still reads the whole sentence. The default
  sign-in and sign-out buttons stay beside the identity, whose words wrap,
  breaking within a word if they must. A replacement `SignInPrompt` wider than
  about 7.5rem takes its own line.
- [Feed navigation](../../../packages/thread-spool/src/react/ui/navigation/navigation.module.css)
  trades numbered pages for a counter, then cuts the order's name short. Under
  12.5rem the order and the pager stack, centred.

The root, replies lists, comment cards and the session strip are CSS size
containers, so their contents give them no intrinsic width. Like the navigation,
the root, replies lists and cards offer `26rem` instead, so a shrink-to-fit host
gets that width however long the comments are. A host wanting the discussion to
fill its column gives it a width. The root's `max-inline-size` of `100%` keeps
the `26rem` within a narrower flex column or grid; a host box sized to its own
content can still be wider than the room around it. The session strip offers `16rem`.

### Thread grid

Every container in a thread — the item, the card, the header, the replies list,
its body and its rows — repeats the same two tracks and the same column gap,
defined once on the root:

```
[gutter = avatar size]  gap  [content]
```

The gutter holds the avatar and the line, and is exactly the avatar's width, so
its centre is the avatar's centre: the stem sits there by construction and a
branch runs from it to the gutter's edge. The column gap is the avatar gap, so
content starts one indent in and a branch always ends one gap before it. A row
spans both tracks, which is what makes its first column the gutter of the list
that owns it; the card and the replies list the row carries start on the content
line. The card and its header each repeat the template, so both lay out on their
own: the card spans the header across its tracks and puts body and footer on the
content line, and the header puts the avatar in the gutter and the identity on
the content line. See [thread CSS](../../../packages/thread-spool/src/react/ui/comments/thread/thread.module.css)
and [card CSS](../../../packages/thread-spool/src/react/ui/comments/card/card.module.css).

Rows are ordinary grid rows with no margins between the card and its list or
between consecutive endpoints. That adjacency is what lets a stem segment end
exactly where the next row's elbow begins; there is no seam constant.

### Thread lines

Each row states which parts of the drawing it owns, as `data-thread-draw` on its
own element — `stem`, `elbow` or `stem elbow` — and the stylesheet draws exactly
those:

- a straight stem, full row height, which the next row's elbow continues exactly;
- an elbow box with an inline-start border, a block-end border and an
  `border-end-start-radius`, spanning from the row top to the branch height and
  across the rest of the gutter.

The elbow box is inflated by half the line width, so its border centre lands on
the stem line and the branch height, and the browser's border-radius overlap
correction yields exactly `min(radius, branch run, branch height)` as the drawn
bend. A row that draws no stem closes the drawing with the elbow's own border and
no stub below it.

Both strokes are borders: the stem is the inline-start border of an otherwise
empty box, the elbow the inline-start and block-end borders of a larger one. That
matters for fractional widths, because the engine rounds each border side to the
device grid — a 1.5px stem and a 1.5px branch both draw as 1px, where a filled box
would have snapped to 2px and left the branch at half its weight.

The stem and the elbow's inline-start edge cover the same column, so a row that
draws both paints it twice. That is deliberate: clipping the elbow's edge away
leaves a seam or a gap there whenever the geometry is fractional, with any colour,
and no clip value fixes both ends — measured values ranged from a gap to a denser
edge depending on width and sub-pixel phase. An overlap is invisible with an
opaque colour, so the line colours are read with their alpha dropped
(`rgb(from … r g b / 1)`): a translucent `--thread-spool-thread-line` or
`--thread-spool-thread-line-active` draws as the same colour, solid. CSS cannot
flatten a colour onto the background, so a host that wants a pale line passes an
opaque pale colour, for example one derived with `color-mix()` against
`--thread-spool-background`.

Shortening the elbow to the curve instead (so the stem owns the straight part) was
also measured and rejected: it leaves the same sliver where the arc leaves the stem
tangentially, and moves the elbow's box edge to the corner.

The card's stem and the rows' stems are borders for the same reason, so the spine
keeps one width where a card meets its control rows.

What remains is antialiasing: the engine snaps vertical edges to whole columns but
renders a horizontal edge at partial coverage, so the branch carries a little more
ink than the stem at larger widths (measured: 0.7px on a 9px stroke) and less at
1px. Where the two meet, one column of the fringe also composes from both shapes.
Neither is avoidable while the corner is a radius rather than a filled shape.

React decides what a row draws, because the facts are structural and it holds
them all: whether the row is the last endpoint, whether a load-more row follows
it, and whether the toggle row is intermediate or the endpoint.

| List state                      | The toggle row              | The last row                          |
| ------------------------------- | --------------------------- | ------------------------------------- |
| Collapsed                       | elbow (it ends the drawing) | n/a — the body is hidden              |
| Expanded, no load-more row      | stem (intermediate)         | the last reply draws an elbow only    |
| Expanded, load-more row present | stem (intermediate)         | the load-more row draws an elbow only |

The stylesheet therefore states what each part looks like and never infers
structure with `:has()` or `:last-child` chains. A row spans the owner's tracks,
draws in the owner's gutter, and hands its decision to [LineRow](../../../packages/thread-spool/src/react/ui/comments/thread/LineRow.tsx); the
rules live in [thread CSS](../../../packages/thread-spool/src/react/ui/comments/thread/thread.module.css).

### Line interaction

The corridor is the gutter column itself: the strip holding the avatar and the
line, and nothing else. A row publishes one corridor covering that column from
its top to its bottom, widened to a 24px pointer minimum when the avatar is
smaller; the column gap is the only thing between the line and the content, and
neither the gap nor the content is hittable. A row that ends the drawing draws no
stem, so its corridor stops at the branch instead of running on to the row
bottom — the same `data-thread-draw` decision drives both, so a corridor and its
stroke cannot disagree. The card publishes the same corridor over its own gutter,
from the avatar bottom to the card bottom.

Every corridor of a drawing runs that list's action: toggle when replies are
loaded, load more when the only row below is a load-more or retry row. The real
toggle/load-more buttons remain the keyboard controls. Hovering any corridor
lights every segment of that drawing and no other. The browser checks in
[thread-lines.spec.ts](../../../apps/consumer/tests/browser/thread-lines.spec.ts)
pin the corridor against the gutter and the drawing it covers.

### Geometry contract and limits

The lines are CSS and do not measure. They follow the root geometry values:

```
--thread-spool-avatar-size
--_thread-spool-avatar-gap
--_thread-spool-reply-space
--_thread-spool-thread-gap
--_thread-spool-collapsed-height
--thread-spool-thread-line-width
--thread-spool-thread-line-radius
```

The avatar size, line width and radius are public inputs, from
[Theme and customization](#theme-and-customization). The other four are private:
they are one coupled system with the avatar size, so a host cannot set them one at
a time, and they may change in any release. The avatar size sets the gutter and therefore the branch
length; the avatar gap sets the column gap between the line and the content. The
tracks and the drawn elbows resolve from the same values. Arbitrary host padding, margins or indentation applied outside
these tokens are out of contract: unlike the measured SVG renderer, a CSS line
cannot discover a box it was not told about. This trade is deliberate: no
observers, no measurement passes, no stale pass, and lines are present in server
markup.

The corridor is the gutter, so it adds no geometry of its own beyond
`--_thread-spool-line-hit-min`: a gutter narrower than that minimum is widened
to a pointer target, and the column gap absorbs the difference.

A list past `maxIndentationDepth` renders no line and stops indenting: it loses
its gutter track, so the cards below it are not pushed further in. The card stem
has no `content`, and no corridor is rendered. A list too
[narrow to indent](#narrow-containers) looks the same, but the stylesheet alone
decides it: the row attributes and corridor elements stay, undrawn and hidden. Line
appearance is the public `--thread-spool-thread-line*` family: colour
(`--thread-spool-thread-line`), hover colour (`--thread-spool-thread-line-active`,
the accent), width and bend.

Implementation attributes are internal, not customization hooks:
`data-thread-node`, `data-thread-lines`, `data-thread-control`,
`data-thread-draw` and `data-thread-line-hit`. Nothing else is published for
layout state: whether a list is expanded and which rows are hidden are read from
the elements that already carry it — the toggle's `aria-expanded` and the reply
body's `hidden`/`aria-busy`.

The line is drawn with pseudo-elements, so a sanitiser must also strip
`data-thread-*` from rendered comment HTML: a body that carried a node attribute
would join the drawing that owns it.

Whole-discussion visibility belongs to the host. Reply toggles and form/status
rendering remain library-owned; an inline form or status message is removed in the
commit that closes it, so no clipped or hidden copy outlives it and no component
adds an Activity boundary.

## Rendered content

The library presents the HTML a host renders from a comment's Markdown; it does not
choose which elements appear or sanitize them. That belongs to the host's renderer
and sanitizer. Every element a CommonMark/GFM renderer emits is styled to fit a
comment, in the [prose CSS](../../../packages/thread-spool/src/react/ui/comments/card/prose.module.css):

- Paragraphs, lists, quotes, code blocks and tables sit 0.65em apart, with the
  first and last child flush with the comment's edges. A list inside a list item
  sits as close to it as the next item does. A task-list item, recognised by its
  leading checkbox, shows the checkbox in place of the bullet.
- Headings `h1`–`h6` all take the comment's text size and a bold weight (650, as
  `strong`), with more room above than below. A comment is not a document, so the
  levels are not told apart by size.
- Links are underlined in the accent colour. Lists, a quote bar, inline code, code
  blocks, images and horizontal rules follow the theme's quiet colours.
- A table scrolls sideways inside the comment rather than widening it, and its cells
  do not wrap. Its header row has the muted surface, and each row a quiet rule. It is
  styled as `display: block`, which some older screen readers announce without table
  semantics. The scrollbar is the browser's own, as on code blocks.

A host that wants larger headings or another table look overrides them in its own
unlayered CSS under `.thread-spool-prose`.

## Collapsed comments

A tall comment body is cut at `collapsedCommentLines` lines, measured in `lh`
against the body's own font size and line height. The cut part fades out under a
mask, so it works on any background in light or dark, and a "Show more" button in
the footnote's quiet style follows. The fade covers three lines, or half the body
where it is shorter. The body takes focus by script only, to hold it when the
button goes, and shows no ring. See
[the option](integration.md#configuration) for when a body collapses.

## Form help

The help button sits at the inline start of a form's bar, its icon in line with
the field's text. The icon is a lighter shade of the grey text colour, over 3:1
against the form in the default palette. As the sort button does, it turns the
main text colour on hover and holds it while the help is open. The help is a
native popover, so it draws above the page whatever the surrounding boxes clip,
and takes the discussion's colours. Browsers with CSS anchor positioning place
it by the button, on whichever side has room; others centre it over the page. It
shows the information, with its line breaks and short gaps between paragraphs,
above the formatting list, each under its title, and scrolls when taller than
24rem or the window allows.

## Sort menu

The sort button opens a native `select`. Browsers that support
`appearance: base-select` draw its list with the theme; others show their own
system list, with the same options and behaviour. The library does not draw a menu
of its own.

## Touch and forced colours

Under a coarse pointer, quiet text buttons grow taller without changing their
text: comment footer actions, reply toggles and load-more buttons to at least
2rem, and session sign-in and sign-out to at least 32px. A fine pointer keeps
the compact line.

In forced colours, whatever shadows or backgrounds drew becomes a system-colour
outline: skeleton shapes, avatars without a picture and code
blocks. A highlighted comment and a focused form get a `Highlight` outline, and
an invalid field gets a dashed inset one. The current page and the checked sort
option keep `Highlight` behind `HighlightText`. Unavailable form buttons and
pager arrows turn `GrayText`.

## Reduced motion

Hover states change at once, with or without reduced motion. Reduced motion
suppresses form focus and expansion transitions, the skeleton pulse and the
empty discussion's blink, the new-comment highlight (it is not drawn), holds the loading arc still in its wound shape, and
leaves scrolling to the host. The blink otherwise happens twice and ends
within five seconds. Focus, cleanup and mount/unmount lifecycle paths remain
active; see [rendering lifecycle](rendering.md#ids-and-accessibility).
