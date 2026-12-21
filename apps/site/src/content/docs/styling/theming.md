---
title: Theming
description: Set the discussion's colours with a few CSS custom properties.
sidebar:
  order: 1
---

:::note
This page is a short summary while the full guide is written. The
[styling reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/styling.md) has the details.
:::

Import `@icouldbreathe/thread-spool/style.css` once. Its rules are scoped to
`.thread-spool-root` and sit in cascade layers, so your own unlayered CSS overrides
them without `!important`, whatever order the stylesheets load in.

Four colours make a palette, and everything else is derived from them:

```css
.thread-spool-root {
  --thread-spool-background: #ffffff;
  --thread-spool-foreground: #0b0d10;
  --thread-spool-accent: #0969da;
  --thread-spool-error: #d93036;
}
```

`--thread-spool-muted`, `--thread-spool-border` and `--thread-spool-secondary` can be
set directly too, for quiet surfaces, outlines and grey text.

The default palette has a light and a dark side, chosen by the standard
`color-scheme` property: `dark` for dark, `light dark` to follow the reader's
system. A palette of your own sets `color-scheme` as well, and uses `light-dark()`
for a value that differs between the two.

For ready-made palettes, see [Example palettes](/styling/palettes/).
