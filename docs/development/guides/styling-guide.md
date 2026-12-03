---
title: Authoring internal styles
type: guide
---

# Authoring internal styles

Use this guide when changing internal component CSS or verifying it in the gallery.
The [styling reference](../reference/styling.md) defines supported customization;
[ADR-0020](../decisions/0020-theme-tokens-colour-schemes-and-author-avatars.md) explains the decisions.

Follow the [presentation area map](../ARCHITECTURE.md#presentation-dependencies).
The discussion assembly owns `src/react/ui/discussion/Discussion.module.css` beside `Discussion.tsx`.
Each UI area/subarea owns a nearby module
such as `comments/card/card.module.css`, imported as `styles`. Card components
may additionally import their prose module as `proseStyles`. Only
`primitives/primitives.module.css` is shared across areas, for loading
indicators, the boxed button, avatars and visually hidden text. Other areas reuse components or
root tokens rather than private sibling styles. Keep `styles/` for layer order, theme and baseline.
Hover states change at once; keep transitions for focus, appearance and resizing.
Static avatar, indentation, row and line geometry
lives in the root [theme](../../../packages/thread-spool/src/react/ui/styles/theme.css);
motion lives with its owner in CSS. The library does not choose how it scrolls: a host that wants smooth scrolling sets `scroll-behavior` on its scroll container, ideally under `prefers-reduced-motion: no-preference`.
A thread item, its card and its replies list share one grid template, so a
geometry change is a token change rather than a new offset. Keep line selectors
in the owning module (`card.module.css` for the card segment, `thread.module.css`
for row stems and elbows), and derive every offset from the geometry tokens.
Which parts a row draws is structural — only React knows whether it is the last
endpoint or whether a load-more row follows — so that decision is a prop on
`LineRow`, mirrored into `data-thread-draw`; the stylesheet then keys on
attributes rather than inferring structure with `:has()` chains. Other layout
state (`data-thread-lines`, `data-thread-control`) stays attribute-driven.
The [styling reference](../reference/styling.md#thread-lines) states the
contract and its limits.

Use short local role names; audit collisions before combining modules (for
example, distinguish collapsed replies from collapsed branches). Keep states
beside their base styles and reduced-motion overrides with their motion owner.
CSS Modules do not remove same-element precedence requirements: avatar base
rules precede the skeleton's stand-in avatar, and line-row base styles precede
last-endpoint overrides. A rule that must win across modules, as the default
avatar's tint does over a card's avatar colours, raises its specificity rather
than relying on load order. Use explicit file imports without area barrels or
forwarding modules. The
[architecture overview](../ARCHITECTURE.md#presentation-dependencies)
maps the area dependencies.

Every module imports `styles/layers.css` using a relative path, then places its
rules in `@layer thread-spool.components`. Scope descendants with
`:where(:global(.thread-spool-root))` so semantic element rules remain local to
the owning discussion. Keep selectors low in specificity and prefer semantic
state attributes: use native `disabled` and `aria-expanded` where applicable,
`aria-disabled` for a button that must keep focus while it is unavailable, and
explicit data attributes for other visual states. Do not rebuild a generic
utility system or style unrelated host elements. Keep nesting shallow and write
one declaration per line.

```css
@import "../styles/layers.css";

@layer thread-spool.components {
  :where(:global(.thread-spool-root)) {
    .header {
      display: flex;
      gap: var(--_thread-spool-space-sm);
    }
  }
}
```

Compose module classes with the stable public hooks (`thread-spool-root`,
`thread-spool-comment`, `thread-spool-form`, `thread-spool-reply`, and
`thread-spool-prose`) and any supplied host classes. Forward the complete class
string to replacement components. Generated module names are implementation
details. Keep public theme inputs and private design variables root-local;
consumers still import one `@icouldbreathe/thread-spool/style.css` file and need
no CSS Modules configuration.

Use `pnpm dev` for the source-based Storybook workbench. Component stories and
the discussion playground refresh directly from library TypeScript and CSS.
The playground offers narrow containers, independent themes, nested replies,
semantic prose, viewer/guest forms, loading, empty and failure states.

Use `pnpm dev:consumer` to check the built public stylesheet in the minimal
verification application. Its browser checks exercise public theme variables,
responsive layout and reduced motion without source aliases. See the
[styling reference](../reference/styling.md) for the
public customization rules.
