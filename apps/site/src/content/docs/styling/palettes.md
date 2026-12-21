---
title: Example palettes
description: Ready-made colour blocks to copy into your own stylesheet.
---

Colours to copy into your own stylesheet, adapted from well-known palettes. They
are examples, not part of the package: change anything that does not suit your
page. The [styling reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/styling.md#theme-and-customization)
describes each property.

Each block styles every discussion on the page. The discussion does not paint your
page, so give the page the palette's background colour. To offer a light and a
dark palette together, scope each block to its own class and pass that class as
`classNames.root`.

Text, grey text, accent, error text and button labels in each palette reach at
least 4.5:1 on the surfaces that show them. Placeholder and disabled text are
exempt. A grey text or border colour set here also applies under
`prefers-contrast: more`, so check that setting if your readers rely on it.

## Catppuccin Latte

```css
.thread-spool-root {
  color-scheme: light;
  --thread-spool-background: #eff1f5;
  --thread-spool-foreground: #4c4f69;
  --thread-spool-accent: #7921dd;
  --thread-spool-error: #d20f39;
  --thread-spool-secondary: #575970;
  --thread-spool-contrast: 2;
}
```

## Catppuccin Mocha

```css
.thread-spool-root {
  color-scheme: dark;
  --thread-spool-background: #1e1e2e;
  --thread-spool-foreground: #cdd6f4;
  --thread-spool-accent: #cba6f7;
  --thread-spool-error: #f38ba8;
}
```

## Gruvbox light

```css
.thread-spool-root {
  color-scheme: light;
  --thread-spool-background: #fbf1c7;
  --thread-spool-foreground: #282828;
  --thread-spool-accent: #076678;
  --thread-spool-error: #9d0006;
  --thread-spool-contrast: 1.5;
}
```

## Gruvbox dark

```css
.thread-spool-root {
  color-scheme: dark;
  --thread-spool-background: #282828;
  --thread-spool-foreground: #ebdbb2;
  --thread-spool-accent: #84a699;
  --thread-spool-error: #ff503b;
  --thread-spool-secondary: #a99e84;
}
```

## Rosé Pine Dawn

```css
.thread-spool-root {
  color-scheme: light;
  --thread-spool-background: #faf4ed;
  --thread-spool-foreground: #464261;
  --thread-spool-accent: #286983;
  --thread-spool-error: #a5566d;
  --thread-spool-secondary: #645f75;
  --thread-spool-contrast: 1.5;
}
```

## Rosé Pine Moon

```css
.thread-spool-root {
  color-scheme: dark;
  --thread-spool-background: #232136;
  --thread-spool-foreground: #e0def4;
  --thread-spool-accent: #9ccfd8;
  --thread-spool-error: #eb6f92;
}
```

## Tokyo Day

```css
.thread-spool-root {
  color-scheme: light;
  --thread-spool-background: #e1e2e7;
  --thread-spool-foreground: #183c98;
  --thread-spool-accent: #0058c0;
  --thread-spool-error: #c70042;
  --thread-spool-muted: #d0d5e3;
  --thread-spool-border: #b4b9d3;
  --thread-spool-contrast: 2;
}
```

## Tokyo Night

```css
.thread-spool-root {
  color-scheme: dark;
  --thread-spool-background: #1a1b26;
  --thread-spool-foreground: #c0caf5;
  --thread-spool-accent: #7aa2f7;
  --thread-spool-error: #f7768e;
  --thread-spool-secondary: #888fb0;
}
```

## Nord light

```css
.thread-spool-root {
  color-scheme: light;
  --thread-spool-background: #eceff4;
  --thread-spool-foreground: #2e3440;
  --thread-spool-accent: #3f608a;
  --thread-spool-error: #a94e58;
  --thread-spool-secondary: #5a5e68;
  --thread-spool-contrast: 1.5;
}
```

## Nord dark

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

```css
.thread-spool-root {
  color-scheme: dark;
  --thread-spool-background: #000000;
  --thread-spool-foreground: #e5e5e5;
  --thread-spool-accent: #8ab4f8;
  --thread-spool-error: #f28b82;
}
```
