---
title: Example palettes
description: Ready-made colour blocks to copy into your own stylesheet.
---

Copy one of the palettes below into your stylesheet. They are examples, not part of the
package, so change what does not suit your page.

| Palette | Schemes |
| --- | --- |
| [Paper](#paper), [Slate](#slate), [Moss](#moss), [Plum](#plum) | Light and dark |
| [Nord](#nord), [Black](#black) | Dark only |

A palette is four colours: background, foreground, accent and error. The library mixes
the quieter colours from them. [Theming](/styling/theming/) explains what each one
colours, and [CSS properties](/reference/css-properties/) lists them all.

## Apply a palette

Copy a block as it is. It sets properties on `.thread-spool-root`, so it styles every
discussion on the page. Then give the page the same background and text colours. The
discussion paints only its own surfaces, so a dark palette on a white page looks wrong.

Paper, Slate, Moss and Plum hold both schemes in one block. `light-dark()` takes the
light colour first and the dark one second, and follows the page's `color-scheme`. Here,
a page uses Paper and follows the reader's system:

```postcss
:root {
  color-scheme: light dark;
  background: light-dark(#faf7f2, #1d1a17);
  color: light-dark(#14100c, #ebe5dc);
}
```

If your app has its own theme switch, set the scheme from it:

```postcss
:root {
  color-scheme: light;
}

:root[data-theme="dark"] {
  color-scheme: dark;
}
```

Keep the `@supports` line around the block. Some build tools, including Vite with its
default settings, rewrite `light-dark()` for older browsers in a way that can lose the
colours. They leave it alone inside `@supports`.

Nord and Black are dark only. Their blocks set `color-scheme: dark` for the discussion.
Set it on the page too, so that its scrollbars and controls match.

To give one discussion its own palette, put the properties under a class and pass it as
`classNames.root`. [Theming](/styling/theming/#scope-a-theme-to-a-class) shows how.

## Contrast

Text, grey text, accent, error text and button labels in each palette reach at least
4.5:1 on the surfaces that show them: the page, forms, muted surfaces and the highlight
on a new comment. The browser checks in the repository measure every block on this page
as published, in each scheme it supports, with the reader's system set to normal
contrast. Placeholder and disabled text are exempt.

Three limits:

- The checks do not cover outlines. When a reader's system asks for more contrast
  (`prefers-contrast: more`), the library draws outlines at 45% of the foreground. By
  calculation, these palettes reach about 3:1 or more that way.
- A grey text colour that a block sets also applies under more contrast, because the
  library uses a colour you set as given. Nord sets its own.
- A palette you change is yours to check.

To make your own, start from a background close to white or black and a foreground close
to the opposite end. The grey text is mixed from the two, so a softer pair leaves it too
faint. If you need one, raise `--thread-spool-contrast` or set
`--thread-spool-secondary` yourself.

## Paper

Warm and quiet, with an amber accent. Suits blogs and essays.

```css
@supports (color: light-dark(#000, #fff)) {
  .thread-spool-root {
    --thread-spool-background: light-dark(#faf7f2, #1d1a17);
    --thread-spool-foreground: light-dark(#14100c, #ebe5dc);
    --thread-spool-accent: light-dark(#7d4a00, #e3b071);
    --thread-spool-error: light-dark(#b42318, #f6938a);
  }
}
```

## Slate

Cool, with an indigo accent. Suits documentation and product pages.

```css
@supports (color: light-dark(#000, #fff)) {
  .thread-spool-root {
    --thread-spool-background: light-dark(#f7f9fc, #131a26);
    --thread-spool-foreground: light-dark(#0b111c, #e1e7f0);
    --thread-spool-accent: light-dark(#4440cf, #a3a8ff);
    --thread-spool-error: light-dark(#c4243a, #ff939c);
  }
}
```

## Moss

A green tint with a deep green accent.

```css
@supports (color: light-dark(#000, #fff)) {
  .thread-spool-root {
    --thread-spool-background: light-dark(#f4f7f2, #171d18);
    --thread-spool-foreground: light-dark(#0a120c, #e1e9e1);
    --thread-spool-accent: light-dark(#28623a, #86cc95);
    --thread-spool-error: light-dark(#b3261e, #f7938b);
  }
}
```

## Plum

A violet tint with a plum accent. Suits personal sites.

```css
@supports (color: light-dark(#000, #fff)) {
  .thread-spool-root {
    --thread-spool-background: light-dark(#fbf7fa, #1f1a20);
    --thread-spool-foreground: light-dark(#170e15, #ece4ec);
    --thread-spool-accent: light-dark(#8a2d82, #e29ddb);
    --thread-spool-error: light-dark(#bf2332, #ff9490);
  }
}
```

## Nord

Adapted from the [Nord](https://www.nordtheme.com/) colour scheme. Its background is a
mid-dark grey, so the block also sets a lighter grey text.

```css
.thread-spool-root {
  color-scheme: dark;
  --thread-spool-background: #2e3440;
  --thread-spool-foreground: #eceff4;
  --thread-spool-accent: #88c0d0;
  --thread-spool-error: #e28189;
  --thread-spool-secondary: #acb1b8;
}
```

## Black

True black, for OLED screens.

```css
.thread-spool-root {
  color-scheme: dark;
  --thread-spool-background: #000000;
  --thread-spool-foreground: #e5e5e5;
  --thread-spool-accent: #8ab4f8;
  --thread-spool-error: #f28b82;
}
```
