---
title: Theming
description: Make the discussion match your site's colours with a few CSS custom properties.
---

:::caution[Work in progress]
This page is a work in progress.
:::

This guide shows how to change the discussion's colours to fit your site. You set a
few CSS custom properties, and the library works out the rest.

## Load the stylesheet

Import the stylesheet once, anywhere in your app:

```ts
import "@icouldbreathe/thread-spool/style.css";
```

Its rules apply only inside `.thread-spool-root`, the element the discussion renders.
It has no global reset and does not touch the rest of your page.

The rules sit in cascade layers (`thread-spool.theme`, `thread-spool.base` and
`thread-spool.components`). CSS that is not in a layer beats layered CSS, so your own
rules win without `!important`, whatever order the stylesheets load in. If you put
your CSS in layers of your own, declare them after the package's.

## Set the four palette colours

A palette is four colours. Set them on `.thread-spool-root`:

```css
.thread-spool-root {
  --thread-spool-background: #ffffff;
  --thread-spool-foreground: #0b0d10;
  --thread-spool-accent: #0969da;
  --thread-spool-error: #d93036;
}
```

| Property                    | What it colours                                        |
| --------------------------- | ------------------------------------------------------ |
| `--thread-spool-background` | The base colour. Surfaces and lines are mixed from it. |
| `--thread-spool-foreground` | Text, and the Post, Reply and Save buttons.            |
| `--thread-spool-accent`     | Links, focus rings, the highlight and hovers.          |
| `--thread-spool-error`      | Error messages, rejected fields and the delete button. |

These are the light defaults. The library does not paint your page, so give the page the same background colour yourself.

The properties must reach the `.thread-spool-root` element itself. Setting them on
`body` or a wrapper has no effect, because the root declares its own defaults. Use
`.thread-spool-root`, a class on that element (see
[Scope a theme to a class](#scope-a-theme-to-a-class)), or a selector such as
`.sidebar .thread-spool-root`.

## Let the library derive the rest

You do not have to pick every colour. The library mixes the foreground into the
background to make the quieter ones:

- `--thread-spool-muted` is a quiet surface: the sort button, code and the session
  strip.
- `--thread-spool-border` is the colour of outlines.
- `--thread-spool-secondary` is grey text.

Thread lines, quote bars and rules are mixed the same way.

The mixes suit a palette of any hue but are not tuned to each one. If one looks
wrong, set it yourself. A value you set is used as given:

```css
.thread-spool-root {
  --thread-spool-border: #c9d1d9;
  --thread-spool-secondary: #57606a;
}
```

### Make the quiet colours stronger or softer

`--thread-spool-contrast` is one number. It sets how far the quiet colours stand apart
from the background: muted surfaces, borders, thread lines and quote bars. It defaults
to `1`.

```css
.thread-spool-root {
  --thread-spool-contrast: 1.25; /* 0.75 would be softer */
}
```

Above `1`, grey text moves towards the main text colour as well. Below `1`, grey text
keeps its default, so a softer setting never costs readability. Accent and error are
not scaled. A muted, border or grey text colour you set yourself is used as given.
The value is clamped between `0` and `4`.

If your foreground is itself soft against your background, raise the number or set
`--thread-spool-secondary` so grey text stays readable.

If a reader's system asks for more contrast (`prefers-contrast: more`), the value is
at least `2` for that reader, and borders get stronger. Colours you set directly are
still used as given, so check the result in that mode if your readers rely on it.

## Support light and dark

The default palette has a light side and a dark side. The standard `color-scheme`
property picks one:

| `color-scheme` value | Result                                 |
| -------------------- | -------------------------------------- |
| `light` (or unset)   | The light side.                        |
| `dark`               | The dark side.                         |
| `light dark`         | The side the reader's system asks for. |

Set it on the root or on any ancestor, such as `:root`. On a dark page that is all
you need:

```css
:root {
  color-scheme: dark;
}
```

The default values are:

| Property                    | Light     | Dark      |
| --------------------------- | --------- | --------- |
| `--thread-spool-background` | `#ffffff` | `#222222` |
| `--thread-spool-foreground` | `#0b0d10` | `#ebebeb` |
| `--thread-spool-accent`     | `#0969da` | `#58a6ff` |
| `--thread-spool-error`      | `#d93036` | `#ff8f8a` |

The dark side also changes the derived colours a little. Muted surfaces and borders
are slightly stronger, forms get a faint tint, and form shadows are stronger, because
a dark page gives a shadow little to show against.

If you declare a dark scheme but paint your page light, the discussion still gets the
dark palette and looks wrong on it. Make the scheme match the page
background.

### Give a colour a light and a dark value

A value you set applies under both schemes. To make a colour differ between them,
use `light-dark()`. It takes the light colour first and the dark one second, and it
follows `color-scheme`:

```css
:root {
  color-scheme: light dark;
}

.thread-spool-root {
  --thread-spool-accent: light-dark(#8250df, #c4a7ff);
}
```

Colours you leave alone keep their defaults on both sides. If you replace the
background, replace the foreground too, so the text stays readable on it.

Browsers without `light-dark()` show the light default under any scheme.

## Scope a theme to a class

A rule on `.thread-spool-root` styles every discussion on the page. To give one
discussion its own theme, or to offer a light and a dark theme together, put the
palette in a class and pass the class as `classNames.root`:

```css
.theme-night {
  --thread-spool-background: #0b1220;
  --thread-spool-foreground: #e2e8f0;
  --thread-spool-accent: #4493f8;
  --thread-spool-error: #fda4af;
  color-scheme: dark;
}
```

```tsx
<ThreadSpool discussionId="hello" classNames={{ root: "theme-night" }} />
```

The class goes on the root element, next to `thread-spool-root`. Each discussion
works out its colours on its own root, so two discussions with different classes
stay independent.

`classNames.root` is one of four class slots. [Customizing](/styling/customizing/)
covers the others.

## Worked example: a dark page

This example puts a dark discussion on a dark page with the same background.

```css
body {
  margin: 0;
  background: #0b1220;
  color: #e2e8f0;
}

.theme-night {
  --thread-spool-background: #0b1220;
  --thread-spool-foreground: #e2e8f0;
  --thread-spool-accent: #4493f8;
  --thread-spool-error: #fda4af;
  color-scheme: dark;
}
```

```tsx
import "@icouldbreathe/thread-spool/style.css";
import { ThreadSpool, ThreadSpoolProvider } from "@icouldbreathe/thread-spool";

export function Comments() {
  return (
    <ThreadSpoolProvider adapter={adapter} config={{ allowAnonymous: true }}>
      <ThreadSpool discussionId="hello" classNames={{ root: "theme-night" }} />
    </ThreadSpoolProvider>
  );
}
```

In this example:

- The page background is yours. The discussion paints only its own surfaces, so the
  `body` rule sets the page behind it.
- `color-scheme: dark` gives the discussion's scrollbars and controls a dark look. It
  also switches on the dark derived colours.
- Only the four palette colours are set. Muted surfaces, borders and grey
  text follow from them.

If the result is close but not right, set one of the derived colours or adjust
`--thread-spool-contrast`.

## Where to go next

- [Example palettes](/styling/palettes/) has ready-made light and dark palettes to
  copy.
- [CSS properties](/reference/css-properties/) lists every `--thread-spool-*`
  property with its default, including thread lines, avatar size and content width.
- [Customizing](/styling/customizing/) covers adding classes, replacing parts and
  adjusting layout.
