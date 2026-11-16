---
title: Authoring internal styles
type: guide
---

# Authoring internal styles

Use this guide when changing internal component CSS or verifying it in the gallery.
The [styling reference](../reference/styling.md) defines supported customization;
[ADR-0007](../decisions/0007-styling-and-customization.md) explains the decisions.

Follow the [presentation area map](../ARCHITECTURE.md#presentation-dependencies).
The discussion assembly owns `src/react/ui/discussion/Discussion.module.css` beside `Discussion.tsx`.
Each UI area/subarea owns a nearby module
such as `comments/card/card.module.css`, imported as `styles`. Card components
may additionally import their prose module as `proseStyles`. Only
`primitives/primitives.module.css` is shared across areas, for collapse transitions,
loading indicators and visually hidden text. Other areas reuse components or root tokens rather than
private sibling styles. Keep `styles/` for layer order, theme, baseline and
shared control transitions. Static avatar, indentation and row geometry lives in
the root [theme](../../../packages/thread-spool/src/react/ui/styles/theme.css);
lifecycle/motion timings still come from
[motion.ts](../../../packages/thread-spool/src/react/ui/utils/motion.ts).
A thread item, its card and its replies list share one grid template, so a
geometry change is a token change rather than a new offset. Keep grid
declarations in the owning modules and use the shared tokens instead of new
offsets. The [styling reference](../reference/styling.md#thread-grid) states the
contract.

Use short local role names; audit collisions before combining modules (for
example, distinguish collapsed replies from collapsed lists). Keep states
beside their base styles and reduced-motion overrides with their motion owner.
CSS Modules do not remove same-element precedence requirements: avatar base
rules precede fallbacks, skeleton shape rules precede circular-avatar overrides,
and grid placement precedes visual overrides. Use explicit file imports
without area barrels or forwarding modules. The
[architecture overview](../ARCHITECTURE.md#presentation-dependencies)
maps the area dependencies.

Every module imports `styles/layers.css` using a relative path, then places its
rules in `@layer thread-spool.components`. Scope descendants with
`:where(:global(.thread-spool-root))` so semantic element rules remain local to
the owning discussion. Keep selectors low in specificity and prefer semantic
state attributes: use native `disabled` and `aria-expanded` where applicable,
and explicit data attributes for other visual states. Do not rebuild a generic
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
