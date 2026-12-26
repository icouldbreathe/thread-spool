---
title: Styling and customization
type: reference
---

# Styling and customization

This reference describes the supported customization and the rules behind the default
styles. To make a change, follow the [styling guide](../guides/styling-guide.md).
[ADR-0023](../decisions/0023-theme-tokens-colour-schemes-and-avatar-shades.md) records
the choices.

The user documentation is the reference for hosts: [CSS
properties](../../../apps/site/src/content/docs/reference/css-properties.md),
[theming](../../../apps/site/src/content/docs/styling/theming.md) and
[customizing](../../../apps/site/src/content/docs/styling/customizing.md).

## Key source modules

Library tests are in
[packages/thread-spool/test/](../../../packages/thread-spool/test/), and `.spec.ts`
files are in [the consumer](../../../apps/consumer/tests/browser/).

| Subject | Source | Tests |
| --- | --- | --- |
| Tokens and palettes | [theme.css](../../../packages/thread-spool/src/react/ui/styles/theme.css) | `contrast.spec.ts` |
| Layer order and resets | [layers.css](../../../packages/thread-spool/src/react/ui/styles/layers.css), [base.css](../../../packages/thread-spool/src/react/ui/styles/base.css) | `internals/styling-contract` |
| Public classes and components | [types.ts](../../../packages/thread-spool/src/react/ui/types.ts) | `internals/styling-contract` |
| Grid and thread lines | [thread.module.css](../../../packages/thread-spool/src/react/ui/comments/thread/thread.module.css), [LineRow.tsx](../../../packages/thread-spool/src/react/ui/comments/thread/LineRow.tsx) | `thread-lines.spec.ts` |
| Rendered comment content | [prose.module.css](../../../packages/thread-spool/src/react/ui/comments/card/prose.module.css) | `internals/comment-content` |

## Stylesheet and cascade

Hosts import `@icouldbreathe/thread-spool/style.css` once. All styles are scoped to
`.thread-spool-root`, with no global reset. The layers have this order:

1. `thread-spool.theme`: defaults.
2. `thread-spool.base`: scoped sizing and element resets.
3. `thread-spool.components`: components, prose and motion.

Unlayered host CSS overrides all of them without `!important`, whatever the load order.

## Theme and customization

The public inputs are the `--thread-spool-*` properties on the root. Four palette
colours are enough for a theme: background, foreground, accent and error. The library
mixes every other colour from them.

Properties that start with `--_thread-spool-` are private, and so are generated class
names. They can change in any release.

### Light and dark

`color-scheme` on the root or an ancestor selects the light or dark palette. The library
does not paint the page, so a host that declares a dark scheme must also paint a dark
page. Browsers without `light-dark()` always get the light palette.

### Contrast

`--thread-spool-contrast` sets how much the quiet colours contrast with the background.
A soft setting never weakens text. `prefers-contrast: more` raises the setting, whatever
the host set.

The default palette must reach these targets in both schemes, and the [contrast
checks](../../../apps/consumer/tests/browser/contrast.spec.ts) enforce them:

- 4.5:1 for text on the page, form and muted surfaces and on a new comment's highlight,
  and for button labels.
  Placeholder and disabled text are exempt.
- 3:1 for form edges under more contrast. By default they are soft on purpose.

Derived colours are plain mixes. The library does not tune them to each palette. A host
with its own palette must check its contrast.

### Borders and lines

`--thread-spool-border` colours outlines only. Thread lines, quote bars, horizontal
rules, the skeleton and link underlines carry meaning, so they do not follow it. The
default design is an outlined one. A borderless or filled look belongs to the host's own
stylesheet.

### Hooks, classes and components

These hooks are stable:

- the classes `.thread-spool-root`, `.thread-spool-comment`, `.thread-spool-avatar`,
  `.thread-spool-form`, `.thread-spool-reply` and `.thread-spool-prose`
- `data-depth` on each thread item, selected as `li[data-depth]`, because a comment's
  HTML can carry the same attribute

`classNames` adds a host's classes to the root, comment, form and reply elements.
`components` replaces `CommentContent` and `SignInPrompt`. A replacement must put the
class string that it receives on its outermost element, and keep the callbacks and
semantics of the part.

## Avatars

A component cannot replace the avatar. Hosts supply [pictures as
data](integration.md#avatars), and shape the box with the avatar size and radius inputs.

Without a picture, a signed-in person gets an initial and a guest gets a silhouette. The
tint of a signed-in person comes from their account `id`, so it is the same everywhere
and does not change with their name. Different accounts can share one.

## Layout

The layout follows the width of its container, never the viewport. Text wraps, and code
blocks and tables scroll inside the comment. Do not hide overflow to conceal a defect.

The host owns the space around the discussion. The avatar size is the one public spacing
value.

Each top-level thread has paint containment, so the browser does not repaint it while
the composer opens or closes. It clips anything drawn further out than the new-comment
highlight. Safari has no `overflow-clip-margin`, so it gets no containment.

The [loading
skeleton](../../../packages/thread-spool/src/react/ui/comments/card/CardSkeleton.tsx)
reuses the card's classes, but its elements are a copy. If you change the card's
structure, change the skeleton too.

### Narrow containers

The library supports containers from 200px wide. In a narrower container, text still
wraps but does not scale down.

| Container | Under | Change |
| --- | --- | --- |
| Discussion | 20rem | Text is one size smaller |
| Replies list | 15rem | Stops indenting and draws no lines, so that text keeps about 10rem at the default avatar size |
| Comment card | 19rem | Footer actions share a line below the time |
| Form bar | 26rem | Buttons share the width, below any message |
| Session strip | 16rem | Shows only the name |
| Navigation | [Several steps](../../../packages/thread-spool/src/react/ui/navigation/navigation.module.css) | A counter replaces the page numbers, then the parts stack |

These parts are CSS size containers, so their contents give them no intrinsic width.
They offer a fixed one instead to a host that shrinks to fit. To make the discussion
fill a column, the host must give it a width.

### Thread grid

Every container in a thread repeats the same two tracks:

```text
[gutter = avatar size]  gap  [content]
```

The gutter holds the avatar and the line. A row spans both tracks of the list that owns
it, and its card starts on the content line. Rows have no margins between them, so each
line segment meets the next without a seam.

### Thread lines

React decides which parts a row draws, because only React knows whether the row is the
last one. It sets `data-thread-draw` to `stem`, `elbow` or `stem elbow`, and the
stylesheet draws exactly those parts:

| List state | The toggle row | The last row |
| --- | --- | --- |
| Collapsed | elbow | None, because the body is hidden |
| Expanded | stem | The last reply draws an elbow |
| Expanded, with a load-more row | stem | The load-more row draws an elbow |

When you change the drawing, keep these properties:

- **Strokes are borders, not filled boxes.** The browser rounds every border the same
  way, so the stem and the branch match at fractional widths.
- **The stem and the elbow overlap.** Clipping either one, or shortening the elbow to
  its curve, leaves a visible seam at fractional sizes. Earlier versions tried both.
- **Lines are opaque.** The overlap would show through a translucent colour, so the
  stylesheet drops the alpha.

### Line interaction

The gutter beside a thread is clickable and runs the list's own action: toggle, or load
more. It stops where the drawing stops. A pointer over it changes the colour of that
thread's lines and no others. It is an extra for pointers only. The real buttons are the
keyboard controls.

### Geometry contract and limits

The lines do not measure anything. They follow the avatar size, line width, line radius
and a set of private tokens in the
[theme](../../../packages/thread-spool/src/react/ui/styles/theme.css). These values are
one coupled system. In return, the lines need no observers and are present in server
markup.

- A line cannot follow space that the host adds. Host padding, margins or indentation on
  thread items are not supported.
- A list deeper than `maxIndentationDepth` draws no line and does not indent.
- The `data-thread-*` attributes are internal. A sanitizer must remove them from comment
  HTML, or a comment can join the drawing around it.

## Rendered content

The host's renderer and sanitizer decide which elements appear. The prose CSS only
styles what a CommonMark or GFM renderer emits.

- All heading levels take the comment's text size, because a comment is not a document.
- A wide table scrolls inside the comment. It needs `display: block` for that, and some
  older screen readers then announce it without table semantics.

A host overrides either one in its own CSS under `.thread-spool-prose`.

## Interaction states

The [user reference](../../../apps/site/src/content/docs/reference/accessibility.md)
lists what each preference changes. Keep these rules:

- **Native controls:** the sort menu is a native `select` and the help is a native
  `popover`. The library draws no menu of its own.
- **Coarse pointers:** quiet text buttons get a taller target, without a change to their
  text.
- **Forced colours:** anything drawn only with a shadow or background needs an outline
  in a system colour.
- **Reduced motion:** transitions, pulses and the new-comment highlight stop. Hover
  states always change immediately. Focus and unmounting stay the same.
- **Scrolling:** the library never sets `scroll-behavior`.
