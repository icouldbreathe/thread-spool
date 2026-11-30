---
title: Theme tokens and default colour schemes
type: decision
id: ADR-0018
status: superseded
date: "2026-11-27"
supersedes:
  - ADR-0016
superseded_by:
  - ADR-0020
---

# Decision 0018: Theme tokens and default colour schemes

## Status and scope

Approved on 2026-11-27. Carries forward
[ADR-0016](0016-css-thread-lines-and-presentation-surface.md) and changes its
public theme inputs, how dark pages are themed, and what the library promises
about colour contrast. Private folder organization, generated class names and CSS
processing tools remain outside this decision.

## Context

Every host page has its own colours. ADR-0016 bounded the theme to ten inputs and
left dark themes entirely to hosts. A dark page that declared only
`color-scheme: dark` therefore kept the light palette, with dark text on the dark
page. Since then, a host has needed to adjust how strongly quiet colours stand
out, the avatar shape and the width of comment text.

Quiet colours are calculated from a few palette colours. Tuning those
calculations until every palette looked good needed a further special case for
each new palette, and one such change hid lines on dark pages that had not
declared a colour scheme. A ready-made theme fits a page that already uses its
palette; most pages have their own colours.

## Decision

### Theme inputs

Expose these root-local theme inputs, all prefixed `--thread-spool-`:

- palette: `background`, `foreground`, `accent` and `error`;
- calculated from the palette, and overridable: `muted`, `border` and
  `secondary` (grey text);
- strength of the calculated quiet colours: `contrast`;
- thread lines: `thread-line`, `thread-line-active`, `thread-line-width` and
  `thread-line-radius`;
- shape and size: `avatar-radius` and `content-width`.

Derive private semantic and design variables at each root. A value a host sets is
used as given.

### Light and dark

The default palette has a light and a dark side, each with neutral background and
text colours, chosen by the standard `color-scheme` property on the root or an
ancestor. A host with its
own colours sets the palette inputs, and declares `color-scheme: dark` for a dark
palette. A browser without `light-dark()` shows the light default.

The library ships no other themes and no theme stylesheets. Example palettes are
documentation and development fixtures that a host may copy; they are not part of
the package's public surface.

Calculated colours have to be serviceable, not ideal, for an arbitrary palette.
Where one looks wrong, the host overrides it; the library does not add rules for
particular palettes.

### Contrast

The default palette, light and dark, reaches at least 4.5:1 for text, grey text,
accent and error on the page, form and muted surfaces, and for button labels.
Placeholder and disabled text are exempt. Form edges are soft by design. Under
`prefers-contrast: more` the default palette's form edges reach at least 3:1, and
no text loses contrast compared with the standard setting. Contrast in a host's
own palette is the host's responsibility. Automated browser checks against the
built stylesheet enforce these targets.

### Stylesheet, hooks and presentation

Own default layout, component states and content typography inside presentation.
Ship one complete static stylesheet through the explicit `./style.css` export.
Consumers need no Tailwind, CSS Modules tooling or host reset.

Scope styles and overlays to their discussion root. Declare cascade layers in the
order `thread-spool.theme`, `thread-spool.base`, `thread-spool.components`. Use
low-specificity selectors and a scoped baseline so ordinary unlayered host CSS can
override package declarations without `!important`; layered hosts place their
override layer after the package layers. Class string order grants no cascade
precedence. Every module imports the shared layer-order declaration.

Expose six stable class hooks: `thread-spool-root`, `thread-spool-comment`,
`thread-spool-avatar`, `thread-spool-form`, `thread-spool-reply`,
`thread-spool-prose`. Support additive root/comment/form/reply classes and
`Avatar`, `CommentContent`, `SignInPrompt` replacement modules in both provider
modes. Keep these types/context in presentation, forward the complete composed
class string to replacements and preserve callbacks/data. Internal module
selectors/variables are unsupported customization details.

Draw thread lines with CSS. Each row states which parts of its drawing it owns
through a private attribute, and the stylesheet draws exactly those with borders
on pseudo-elements; geometry is root theme CSS alone. The corridor over the
gutter, the single action published per list, and the attributes that carry this
are implementation details, not hooks. Do not introduce a feed-wide drawing
surface, an SVG overlay, or measured line geometry shared with JavaScript.

Use CSS Modules internally and keep component states/motion with their owner. Keep
portals within the instance's theme scope without body-level theme duplication.
CSS owns static and responsive layout; runtime positioning may use inline values,
but geometry has no JavaScript source of truth. Preserve accessibility, responsive
layouts and reduced-motion support.

## Alternatives and consequences

Shipping preset themes gives matching pages a finished look, but each theme needs
its own colours, checks, exports and upkeep for few hosts. Calculating every
quiet colour well for any palette keeps the input count low at the price of
formulas that are hard to predict and change. Exposing every internal colour
would let hosts fix anything and would make the internal design a compatibility
surface; grey text is added because reading depends on it.

Following `color-scheme` makes a dark page work without configuration. A host that
declares a dark or `light dark` scheme but paints its page light gets the dark
palette on it. A single palette value set by a host applies under both schemes, so
a host that sets one of background and foreground sets the other as well.

Per-row thread lines keep the reasoning of ADR-0016: an overlay that measures
anchors pays for each change, cannot render on the server and escapes host CSS.

The bounded contract gives hosts predictable customization while retaining freedom
to reorganize internals. Maintaining class forwarding, layer order, portal scope,
a complete stylesheet and the contrast targets is a release responsibility, and
every added input widens what hosts may depend on.

## Evidence and related decisions

- [Styling reference](../reference/styling.md)
- [Styling guide](../guides/styling-guide.md)
- [Theme CSS](../../../packages/thread-spool/src/react/ui/styles/theme.css)
- [Thread CSS](../../../packages/thread-spool/src/react/ui/comments/thread/thread.module.css)
- [CSS thread lines](https://github.com/icouldbreathe/thread-spool/issues/46)
- [Content and sanitization authority](0002-comment-domain-and-content.md)
- [Package delivery](0008-package-delivery.md)
- Superseded: [ADR-0016](0016-css-thread-lines-and-presentation-surface.md)
