---
title: Change internal styles
type: guide
---

# Change internal styles

Use this guide to change how the library looks. To style the library from a host, see
the [user documentation](../../../apps/site/src/content/docs/styling/theming.md)
instead.

## Find the style

1. Run `pnpm dev` and open a story that shows the part.
2. Inspect the element in the browser. A class such as `_header_1v66w_67` comes from
   `.header` in a CSS Module.
3. Open the module beside the component. For example, the header of a comment uses
   `comments/card/card.module.css`.

If the value is a `--_thread-spool-*` variable, it comes from
[theme.css](../../../packages/thread-spool/src/react/ui/styles/theme.css). Other parts
can use the same variable.

## Choose where to change it

- **One part looks wrong:** change its module.
- **A colour, size, space or duration that several parts share:** change the variable in
  `theme.css`.
- **Avatar size, thread lines or indentation:** change a variable. Do not change a
  single offset. The parts of a thread share one grid. If one part moves alone, the
  lines separate. Read [thread lines](../reference/styling.md#thread-lines) first.
- **Something that a host must be able to set:** [add a public
  property](#add-a-public-property).

Do not use the module of another UI area. Reuse its component, or move the shared style
to `primitives/`.

## Write the rule

Every module has this shape. The layer lets hosts override the rule, and the `:where`
keeps it inside the discussion:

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

- Match real state, such as `[aria-expanded]` or a `data-` attribute that React sets.
- If two modules style one element, raise the specificity of the rule that must win.
  Load order is not reliable.
- If a button must keep focus while it works, use `aria-disabled`. Do not use
  `disabled`.
- Do not animate hover states or set `scroll-behavior`.

## Add a public property

1. Declare `--thread-spool-<name>` with its default in `theme.css`.
2. Add a row to `themeTokens` in
   [settings.ts](../../../apps/workbench/src/discussion/settings.ts). The row gives the
   playground a control.
3. Add the property to the [CSS
   properties](../../../apps/site/src/content/docs/reference/css-properties.md) page for
   hosts.
4. If the colour of text or edges depends on the property, add a check to
   [contrast.spec.ts](../../../apps/consumer/tests/browser/contrast.spec.ts).

A public property is a promise to hosts. Unless a host has a reason to change the value,
use a private variable.

## Check the result

Look at the part in each of these conditions. The playground has controls for the first
two, and the browser's developer tools emulate the others:

- a light and a dark palette
- the narrowest and the widest discussion width
- forced colours, where shadows and backgrounds disappear
- reduced motion

Then run the check that fits the change:

| Change | Command |
| --- | --- |
| Any CSS | `pnpm --filter @thread-spool/workbench test:stories` |
| Colours | `pnpm --filter @thread-spool/consumer test:browser contrast` |
| Thread lines, avatar size or indentation | `pnpm --filter @thread-spool/consumer test:browser thread-lines` |
| Public classes or replacement components | `pnpm test:unit test/internals/styling-contract.test.tsx` |

The consumer's browser tests need a current build. Run `pnpm check:consumer` first.
