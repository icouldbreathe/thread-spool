---
title: CSS thread lines and the expanded presentation surface
type: decision
id: ADR-0016
status: superseded
date: "2026-11-20"
supersedes:
  - ADR-0007
superseded_by:
  - ADR-0018
---

# Decision 0016: CSS thread lines and the expanded presentation surface

## Status and scope

Approved on 2026-11-20. Carries forward [ADR-0007](0007-styling-and-customization.md)
except for the size of the public theme and class-hook surface and the mechanism that
draws thread lines; private folder organization, generated class names and CSS processing
tools remain outside this decision.

## Context

ADR-0007 bounded the public surface to six palette inputs and five class hooks, and left
the drawing of thread lines to JavaScript: an SVG overlay measured anchors, wrote path
data, and needed a pass per change, a size observer per item, and follow-up passes while
anything moved. That mechanism also leaked its geometry into a shared constants module and
into inline root variables, so a host restyling indentation, padding or avatar size left
the shared values behind.

Laying every container in a thread out on one grid removes what the measurement was for:
where a row is, and how tall it is, are the row's own layout facts.

## Decision

Own default layout, component states and content typography inside presentation. Ship one
complete static stylesheet through the explicit `./style.css` export. Consumers need no
Tailwind, CSS Modules tooling or host reset.

Scope styles and overlays to their discussion root. Declare cascade layers in the order
`thread-spool.theme`, `thread-spool.base`, `thread-spool.components`. Use low-specificity
selectors and a scoped baseline so ordinary unlayered host CSS can override package
declarations without `!important`; layered hosts place their override layer after the
package layers. Class string order grants no cascade precedence. Every module imports the
shared layer-order declaration.

Expose ten root-local theme inputs, all prefixed `--thread-spool-`: background,
foreground, muted, border, accent and error, plus the thread-line colour, its active
colour, its width and its bend radius. Derive private semantic/design variables at each
root. Hosts supply dark themes through those inputs rather than a separate hardcoded dark
palette.

Expose six stable class hooks: `thread-spool-root`, `thread-spool-comment`,
`thread-spool-avatar`, `thread-spool-form`, `thread-spool-reply`, `thread-spool-prose`.
Support additive root/comment/form/reply classes and `Avatar`, `CommentContent`,
`SignInPrompt` replacement modules in both provider modes. Keep these types/context in
presentation, forward the complete composed class string to replacements and preserve
callbacks/data. Internal module selectors/variables are unsupported customization details.

Draw thread lines with CSS. Each row states which parts of its drawing it owns through a
private attribute, and the stylesheet draws exactly those with borders on pseudo-elements;
geometry is root theme CSS alone. The corridor over the gutter, the single action published
per list, and the attributes that carry this are implementation details, not hooks. Do not
introduce a feed-wide drawing surface, an SVG overlay, or measured line geometry shared with
JavaScript.

Use CSS Modules internally and keep component states/motion with their owner. Keep portals
within the instance's theme scope without body-level theme duplication. CSS owns static and
responsive layout; runtime positioning may use inline values, but geometry has no
JavaScript source of truth. Preserve accessibility, responsive layouts and reduced-motion
support.

## Alternatives and consequences

Measuring anchors and drawing paths in an overlay (the previous decision) stays correct for
arbitrary host layout, but pays a measurement per change, must follow animation, cannot
render on the server, and moves the drawing outside the host's own CSS overrides. Drawing
per row without row-published state cannot express "a stem stops at the last drawn
endpoint". Advertising the row attributes as customization would turn an internal drawing
contract into a compatibility surface, which the bounded contract exists to prevent.

The bounded contract gives hosts predictable customization while retaining freedom to
reorganize internals. Maintaining class forwarding, layer order, portal scope and a
complete stylesheet becomes a release responsibility, and adding theme inputs widens that
responsibility by four values that hosts may now depend on.

## Evidence and related decisions

- [Styling reference](../reference/styling.md)
- [Styling guide](../guides/styling-guide.md)
- [Thread CSS](../../../packages/thread-spool/src/react/ui/comments/thread/thread.module.css)
- [CSS thread lines](https://github.com/icouldbreathe/thread-spool/issues/46)
- [Content and sanitization authority](0002-comment-domain-and-content.md)
- Superseded: [ADR-0007](0007-styling-and-customization.md)
