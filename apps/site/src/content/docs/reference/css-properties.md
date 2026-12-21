---
title: CSS properties
description: Every `--thread-spool-*` custom property, its default and what it changes.
---

:::caution[Work in progress]
This page is a work in progress.
:::

This page lists every CSS custom property you can set. To learn how the palette works,
read [Theming](/styling/theming/). For classes, replacement parts and layout, read
[Customizing](/styling/customizing/). For ready-made values, copy an
[example palette](/styling/palettes/).

There are 15 properties. Each is one of two kinds:

- **Input.** A value you choose. The library has a default for it.
- **Derived.** A value the library works out from the inputs. If you set it, the library
  uses your value as given.

## Where to set them

Set every property on the `.thread-spool-root` element. Use a rule on
`.thread-spool-root`, or a class you pass as `classNames.root`. The root declares its
own defaults, so a value on `body` or on a wrapper has no effect. Your rules win over
the library's without `!important`.

```css
.thread-spool-root {
  --thread-spool-accent: #8250df;
  --thread-spool-avatar-size: 40px;
}
```

Each discussion works out its values on its own root. Two discussions with different
classes stay independent.

A value you set applies under both light and dark. To use a different value in each
scheme, write it with `light-dark()`. [Theming](/styling/theming/) shows how.

## Palette inputs

Four colours make a palette. The library derives its other colours from them.

| Property                    | Kind  | Light     | Dark      | What it changes                                            |
| --------------------------- | ----- | --------- | --------- | ---------------------------------------------------------- |
| `--thread-spool-background` | Input | `#ffffff` | `#222222` | The base colour. Surfaces and lines are mixed from it.     |
| `--thread-spool-foreground` | Input | `#0b0d10` | `#ebebeb` | Text and the main button. Derived colours mix it in.       |
| `--thread-spool-accent`     | Input | `#0969da` | `#58a6ff` | Links, focus rings, the highlight, hovers and avatar tint. |
| `--thread-spool-error`      | Input | `#d93036` | `#ff8f8a` | Error messages and invalid fields.                         |

The dark column applies when `color-scheme` is `dark`, or is `light dark` and the
reader's system is dark. The light column applies otherwise. A browser without
`light-dark()` always shows the light column.

If you replace the background, replace the foreground too. The library does not paint
your page, so give the page the same background yourself.

## Derived colours

The library mixes the foreground into the background to make these. Each is a plain
mix. It works for a palette of any hue but is not tuned to each one. If one looks wrong
on your palette, set it.

| Property                   | Kind    | Light default                    | Dark default                     | What it changes                                                         |
| -------------------------- | ------- | -------------------------------- | -------------------------------- | ----------------------------------------------------------------------- |
| `--thread-spool-muted`     | Derived | 6% foreground in the background  | 8% foreground in the background  | Quiet surfaces: the sort button, code, table headers, the session strip |
| `--thread-spool-border`    | Derived | 11% foreground in the background | 12% foreground in the background | Outlines: the composer and form edges, dividers in forms, the sort list |
| `--thread-spool-secondary` | Derived | 65% foreground in the background | 65% foreground in the background | Grey text, such as a comment's meta line and footer actions             |

Each default is the share of foreground mixed into the background, before
[`--thread-spool-contrast`](#contrast) scales it. Above a contrast of `1`,
`--thread-spool-secondary` moves towards the main text colour. It reaches 85% at `2`.

`--thread-spool-border` colours outlines only. If you set it to `transparent`, the
outlines disappear, but the forms keep the structure those outlines held together: a
session strip, dividers and a button bar. A borderless or filled look is a different
design. Build it in your own stylesheet.

Thread lines, quote bars, horizontal rules and the loading skeleton do not follow the
border. They use their own mix of the foreground, so hiding every outline does not hide
them. Thread lines have their own properties, listed [below](#thread-lines).

## Contrast

| Property                  | Kind  | Default | What it changes                                                 |
| ------------------------- | ----- | ------- | --------------------------------------------------------------- |
| `--thread-spool-contrast` | Input | `1`     | How strongly the quiet colours stand apart from the background. |

It takes a number. Anything else is ignored and `1` is used. Values are limited to
between `0` and `4`.

```css
.thread-spool-root {
  --thread-spool-contrast: 1.25; /* 0.75 would be softer */
}
```

The number scales how much foreground goes into these colours:

- `--thread-spool-muted`
- `--thread-spool-border`, and the form lines made from it
- Thread lines and quote bars

It also moves grey text, but only upwards. Above `1`, `--thread-spool-secondary`
strengthens towards the main text. Below `1` it keeps its default, so a softer setting
never costs readability. Accent and error colours are not scaled. A muted, border or
grey text colour you set directly is used as given.

A reader whose system asks for more contrast (`prefers-contrast: more`) gets at least
`2`, whatever you set. That strengthens lines and grey text, and draws the border at
45% of the foreground. Muted surfaces stay at your setting, so text on them loses no
contrast. A border or grey text colour you set directly is still used as given.

## Avatars

| Property                       | Kind  | Default | What it changes                                                                    |
| ------------------------------ | ----- | ------- | ---------------------------------------------------------------------------------- |
| `--thread-spool-avatar-radius` | Input | `30%`   | The corner radius of avatars, as a share of the box. `50%` is a circle.            |
| `--thread-spool-avatar-size`   | Input | `32px`  | The avatar's side, and the gutter that thread lines and the comment column follow. |

`--thread-spool-avatar-radius` is a share of the box, so the smaller avatar in the
session strip and a comment's avatar keep the same shape.

`--thread-spool-avatar-size` is supported from `20px` to `48px`. It sets the avatar's
side and the width of the gutter, so the thread lines, their branches and the comment
column all follow it. It is the only public spacing value. The gaps and spaces around
it are fixed.

In a narrow container, a bigger avatar leaves less room for text.

## Layout

| Property                       | Kind  | Default | What it changes                                                                |
| ------------------------------ | ----- | ------- | ------------------------------------------------------------------------------ |
| `--thread-spool-content-width` | Input | `66ch`  | The widest that comment text and the inline reply, edit and delete forms grow. |

A column narrower than this limit is still filled. A `ch` value counts characters at
the comment text's size, and the inline forms share that size. The composer and the
navigation always span the whole discussion. Use `none` to remove the limit.

```css
.thread-spool-root {
  --thread-spool-content-width: 72ch;
}
```

## Thread lines

CSS draws the lines that connect a comment to its replies. Four properties change how
they look.

| Property                            | Kind    | Default                          | What it changes                          |
| ----------------------------------- | ------- | -------------------------------- | ---------------------------------------- |
| `--thread-spool-thread-line`        | Derived | 14% foreground in the background | The colour of the lines.                 |
| `--thread-spool-thread-line-active` | Derived | `--thread-spool-accent`          | The colour of the lines while hovered.   |
| `--thread-spool-thread-line-width`  | Input   | `2px`                            | The stroke width.                        |
| `--thread-spool-thread-line-radius` | Input   | `10px`                           | How far the corner of each branch bends. |

The 14% default is scaled by [`--thread-spool-contrast`](#contrast), like the other
quiet colours.

Both colours are drawn opaque. The library ignores any alpha in them, so a translucent
colour draws as the same colour, solid. CSS cannot flatten a colour onto the background
for you. For a pale line, pass an opaque pale colour, for example one made with
`color-mix()` against `--thread-spool-background`.

```css
.thread-spool-root {
  --thread-spool-thread-line: color-mix(in srgb, #8250df 30%, var(--thread-spool-background));
  --thread-spool-thread-line-width: 3px;
  --thread-spool-thread-line-radius: 16px;
}
```

The bend is the smallest of `--thread-spool-thread-line-radius`, the branch's length and
the branch's height, so a very large radius has no further effect. The branch length
follows the avatar size.

The lines do not measure anything. They follow the avatar size, the line width, the
radius and fixed private spacing. Padding, margins or indentation that you add around
the thread are unsupported: a CSS line cannot find a box it was not told about.

A list nested deeper than `maxIndentationDepth` draws no line and stops indenting. The
[configuration reference](/reference/configuration/) describes that option.

## Private properties

The stylesheet also declares properties that start with `--_thread-spool-`. They hold
semantic roles (focus rings, disabled controls, form surfaces), shared spacing, type,
radius and motion values, and the geometry the thread lines depend on. They are not
public. Do not set or read them in your own CSS. Some form one coupled system with
the avatar size, so changing one alone breaks the layout. Any of them can change in
any release.
