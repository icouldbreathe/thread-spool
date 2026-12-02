---
title: Inline form ownership and instant rendering
type: decision
id: ADR-0017
status: superseded
date: "2026-11-20"
supersedes: null
superseded_by:
  - ADR-0019
---

# Decision 0017: Inline form ownership and instant rendering

## Status and scope

Approved on 2026-11-20. Covers who owns an inline reply/edit form, when it exists in
the document, and where focus goes when it closes. Query, mutation and cache ownership
remain governed by [ADR-0011](0011-internal-cache-and-browser-loading.md) and
[ADR-0013](0013-comment-collections-and-mutation-consistency.md).

## Context

The discussion owned one active inline form and published it through the interaction
context, so only one form could be open at a time and every open or close replaced a value
that every thread node read. The form sat inside a disclosure primitive that animated its
height: the primitive kept the closing form mounted behind `aria-hidden` and `inert`, a
second wrapper retained the outgoing instance for the exit, and both forms delayed
focusing their textarea by the animation duration. The same primitive's overflow clip cut
a focus ring inside comment prose.

## Decision

Each comment card owns its inline reply/edit selection and its own instance counter. Forms
on different comments are independent: opening, closing, submitting or failing one leaves
the others alone. Within one card, opening reply or edit replaces the other.

A completion may only close the form instance that started it, so an older delete or write
that lands after a newer form opened leaves the newer form and its input intact.

The selected form exists in the document only while it is selected, keyed by its instance
so each opening starts with fresh input and feedback. Closing removes it in the same
commit: there is no disclosure primitive, no retained outgoing instance, no exit timer and
no hidden copy that stays focusable or reachable. Status messages likewise render from
current state instead of being retained for an exit.

Focus is explicit rather than delegated to a primitive. The composer is focused in the
commit that mounts it. Escape closes an open form unless a submit is in flight. Cancel,
Escape and a completed submit return focus to the Reply or Edit button that the footer
renders again, which is a new node rather than the one that opened the form. A completed
deletion places no focus itself, because that button may no longer exist; where focus
belongs afterwards is the host's decision.

Shared timing keeps only what is still motion: the highlight fade's CSS duration and its
dwell. A delay before scrolling to a newly rendered page belongs to navigation, not to
motion.

## Alternatives and consequences

Keeping the animation and following it with per-frame measurement ties a static interaction
to a rendering cost. Animating the disclosure in CSS while keeping the element mounted
preserves motion, but it preserves the draft across close as well, which the keyed instance
deliberately discards. `<Activity mode="hidden">` hides with `display: none` and keeps
state — the opposite of a fresh instance, and it rules out any later entry transition.

Forms open and close without motion, which puts the caret in the textarea in the commit
that renders it. Focus correctness now depends on the explicit return path rather than on
the primitive's blur, and the trigger is looked up in the DOM because the footer replaces
it while the form is open.

## Evidence and related decisions

- [Rendering reference: form feedback and submission](../reference/rendering.md#form-feedback-and-submission)
- [Styling reference: layout](../reference/styling.md#layout)
- [Comment card](../../../packages/thread-spool/src/react/ui/comments/card/CommentCard.tsx),
  [reply form](../../../packages/thread-spool/src/react/ui/forms/create/ReplyForm.tsx) and
  [edit form](../../../packages/thread-spool/src/react/ui/forms/edit/EditForm.tsx)
- [Inline form lifecycle](https://github.com/icouldbreathe/thread-spool/issues/47)
- [In-memory comment input](0012-in-memory-comment-input.md)
