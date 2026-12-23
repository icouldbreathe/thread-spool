---
title: Native browser controls for menus and popovers
type: decision
id: ADR-0031
status: approved
date: "2026-12-21"
---

# Decision 0031: Native browser controls for menus and popovers

## Status and scope

Approved on 2026-12-21. Covers every part of the interface that opens over the page:
today the sort menu and the form help. Forms open inline, as decided in
[ADR-0019](0019-inline-forms-footer-actions-and-dismissal.md).

## Context

A part that opens over the page needs keyboard, touch and screen reader behaviour,
must not be clipped by the host's containers, and must keep the discussion's theme.
Browsers now provide this, but support for the newest features differs.

## Decision

The library uses the browser's own controls for anything that opens over the page:

- A choice from a list is a native `select`.
- Anything else is a native `popover`, opened by a button and kept beside it in the
  markup.

The library has no menu, tooltip or positioning code of its own, and no dependency or
polyfill for them.

Every part works without the newest browser features. They may improve its look,
placement or ways to open it, and nothing else may depend on them:

| Without | Result |
| --- | --- |
| Customizable `select` | The open sort list has the system's look |
| Anchor positioning | The help opens in the centre of the page |
| Interest invokers | The help opens on a press, not on hover or focus |
| Popovers | The help and its button are hidden |

The library adds script only where the discussion has a rule of its own. Escape closes
open help before anything else, and help closes when focus leaves its form.

A part that no native control can express, such as a searchable list, needs a new
decision.

## Alternatives and consequences

- **A positioning library, such as Floating UI,** would behave the same in every
  browser. Every host would download it, and the library would manage opening, closing
  and a portal itself.
- **A menu of our own** would look the same in every browser. The library would have to
  maintain its keyboard, touch and screen reader behaviour, and phones would lose their
  system picker.
- **Polyfills** would add code to every host for features that are optional here.

The accepted cost is that the sort menu and the help look and behave differently
between browsers, and that a host cannot theme the open sort list in all of them.

## Evidence and related decisions

- [Interaction states](../reference/styling.md#interaction-states) and
  [help popover](../reference/rendering.md#help-popover)
- [Issue 52](https://github.com/icouldbreathe/thread-spool/issues/52): browser targets,
  and which versions support these features
- [ADR-0008](https://github.com/icouldbreathe/thread-spool/blob/d86c607f76022928f9616b1b5bc756b9645770e9/docs/development/decisions/0008-package-delivery.md): its line on keeping Floating UI is out of date
- [ADR-0023](0023-theme-tokens-colour-schemes-and-avatar-shades.md): overlays stay in
  their root's theme scope
