---
title: Example palettes
description: Ready-made colour blocks to copy into your own stylesheet.
---

:::caution[Work in progress]
This page is a work in progress.

To do: the Tokyo Day accent is just under 4.5:1 on the new-comment highlight.
:::

Copy one of the palettes below into your stylesheet. They are adapted from well-known
colour schemes: Catppuccin, Gruvbox, Rosé Pine, Tokyo, Nord and a plain black. They are
examples, not part of the package, so change what does not suit your page.

A palette is four colours: background, foreground, accent and error. Some blocks also
set `--thread-spool-secondary`, `--thread-spool-contrast`, or the muted and border
colours. Keep those lines. [Theming](/styling/theming/) explains what each property
colours and what the library derives from it. [CSS properties](/reference/css-properties/)
lists them all.

**Apply a palette.** Copy a block as it is. It sets properties on
`.thread-spool-root`, so it styles every discussion on the page. Then give the page
the palette's background and text colours. The discussion paints only its own
surfaces, so a dark palette on a white page looks wrong. Use the block's
`--thread-spool-background` value as the page colour.

To offer a light and a dark palette together, put each one under its own class and
choose the class from your app's theme. This example pairs Catppuccin Latte and
Mocha. The properties are copied from the blocks below. Only the selector changes:

```postcss
:root {
  color-scheme: light;
  background: #eff1f5;
  color: #4c4f69;
}

:root[data-theme="dark"] {
  color-scheme: dark;
  background: #1e1e2e;
  color: #cdd6f4;
}

.palette-light {
  color-scheme: light;
  --thread-spool-background: #eff1f5;
  --thread-spool-foreground: #4c4f69;
  --thread-spool-accent: #7921dd;
  --thread-spool-error: #d20f39;
  --thread-spool-secondary: #575970;
  --thread-spool-contrast: 2;
}

.palette-dark {
  color-scheme: dark;
  --thread-spool-background: #1e1e2e;
  --thread-spool-foreground: #cdd6f4;
  --thread-spool-accent: #cba6f7;
  --thread-spool-error: #f38ba8;
}
```

```tsx
import "@icouldbreathe/thread-spool/style.css";
import { ThreadSpool } from "@icouldbreathe/thread-spool";

const rootClass = { light: "palette-light", dark: "palette-dark" };

// Render inside your ThreadSpoolProvider.
export function Comments({ theme }: { theme: "light" | "dark" }) {
  return <ThreadSpool discussionId="hello" classNames={{ root: rootClass[theme] }} />;
}
```

Set `data-theme="dark"` on `<html>` when your app's theme is dark, and pass the same
value as `theme`. To follow the reader's system, read
`window.matchMedia("(prefers-color-scheme: dark)")` and use the result for both.

Use two classes. With one class and a `@media (prefers-color-scheme: dark)` rule for
the dark block, any line only the light block sets stays in force in the dark block,
here `--thread-spool-secondary` and `--thread-spool-contrast`.

To give one discussion its own palette, use a single class the same way.
[Theming](/styling/theming/) covers scoping. `classNames.root` is one of four class
slots, and [Customizing](/styling/customizing/) describes the others.

**Contrast.** Text, grey text, accent, error text and button labels in each palette
reach at least 4.5:1 on the page, form and muted surfaces that show them. The browser
checks in the repository measure every block on this page as published, with the
reader's system set to normal contrast. Placeholder and disabled text are exempt.

Three limits:

- The checks do not cover outlines or the brief highlight on a new comment. When a
  reader's system asks for more contrast (`prefers-contrast: more`), the library draws
  outlines at 45% of the foreground. By calculation, the dark palettes here reach about
  3:1 or a little more that way. The light ones fall short of it.
- A grey text or border colour a block sets also applies under more contrast, because
  the library uses a colour you set as given. Tokyo Day sets its own border. Check
  that setting if your readers rely on it.
- A palette you change is yours to check.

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
