---
title: Static package styling and scoped customization
type: decision
id: ADR-0007
status: approved
date: "2026-10-24"
supersedes: null
superseded_by: null
---

# Decision 0007: Static package styling and scoped customization

## Status and scope

Approved on 2026-10-24 as a retrospective record of the delivered styling contract. Exact private
folder organization, generated class names and CSS processing tools are outside
this decision.

## Context

The original utility strings relied on host Tailwind/prose/reset styles. A
standalone library needs complete defaults, predictable host overrides and
independently themed instances, including tooltips and other overlays.

## Decision

Own default layout, component states and content typography inside presentation.
Ship one complete static stylesheet through the explicit `./style.css` export.
Consumers need no Tailwind, CSS Modules tooling or host reset.

Scope styles and overlays to their discussion root. Declare cascade layers in
the order `thread-spool.theme`, `thread-spool.base`, `thread-spool.components`.
Use low-specificity selectors and a scoped baseline so ordinary unlayered host
CSS can override package declarations without `!important`; layered hosts place
their override layer after the package layers. Class string order grants no
cascade precedence. Every module imports the shared layer-order declaration.

Expose six root-local theme inputs: background, foreground, muted, border,
accent and error, all prefixed `--thread-spool-`. Derive private semantic/design
variables at each root. Hosts supply dark themes through those inputs rather
than a separate hardcoded dark palette.

Expose five stable class hooks: `thread-spool-root`, `thread-spool-comment`,
`thread-spool-form`, `thread-spool-reply`, `thread-spool-prose`. Support additive
root/comment/form/reply classes and `Avatar`, `CommentContent`, `SignInPrompt`
replacement modules in both provider modes. Keep these types/context in
presentation, forward the complete composed class string to replacements and
preserve callbacks/data. Internal module selectors/variables are unsupported
customization details.

Use CSS Modules internally and keep component states/motion with their owner.
Keep portals within the instance's theme scope without body-level theme
duplication. CSS owns static/responsive layout; runtime positioning and measured
behavior may use inline values. Geometry shared with JavaScript has one source
of truth. Preserve accessibility, responsive layouts and reduced-motion support.

## Alternatives and consequences

Host utilities reduce shipped styling but make default rendering dependent on
application setup. Global selectors/body-level themes break isolation. Exposing
every token or component creates a large compatibility surface. Runtime styling
adds machinery unnecessary for these static defaults.

The bounded contract gives hosts predictable customization while retaining
freedom to reorganize internals. Maintaining class forwarding, layer order,
portal scope and a complete stylesheet becomes a release responsibility.

## Evidence and related decisions

- [Styling contract](../architecture/target-library.md#styling-contract)
- [Completed styling migration](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/package-extraction/phase-06-styling-contract-migration.md)
- [Private UI organization](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/ui-area-organization/plan.md)
- [Content and sanitization authority](0002-comment-domain-and-content.md)
- [Manual reduced-motion acceptance, 2026-10-22](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/package-extraction/phase-06-styling-contract-migration.md#manual-reduced-motion-acceptance--2026-10-22)
- [Production consumer manual acceptance, 2026-10-23](https://github.com/icouldbreathe/thread-spool/blob/cd68e8f831b8e4cbaeac8157f07d55dd8dd0731f/docs/plans/tsdown-migration/phase-04-browser-acceptance.md#reduced-motion-acceptance--2026-10-23)
