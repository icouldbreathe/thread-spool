---
title: Inline forms, footer actions and dismissal
type: decision
id: ADR-0019
status: approved
date: "2026-11-28"
supersedes:
  - ADR-0017
superseded_by: null
---

# Decision 0019: Inline forms, footer actions and dismissal

## Status and scope

Approved on 2026-11-28. Carries forward
[ADR-0017](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0017-inline-form-ownership-and-instant-rendering.md) and changes which
footer actions a comment offers while one of its forms is open, and what Escape
does. Covers who owns the inline reply, edit and delete forms, when they exist in
the document, and where focus goes when they close. Query, mutation and cache
ownership remain governed by
[ADR-0011](0011-internal-cache-and-browser-loading.md) and
[ADR-0013](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0013-comment-collections-and-mutation-consistency.md); unfinished input
stays in memory as [ADR-0012](0012-in-memory-comment-input.md) decided.

## Context

ADR-0017 gave each comment card its own inline form, keyed by instance so every
opening started with fresh input, and let Escape close a form unless a submit was
in flight. Two cases then lose writing the reader never asked to discard: Escape
in a reply that has text, and a click on Edit or Delete while a half-written reply
is open on the same comment, which replaces the reply. A delete confirmation has
since joined reply and edit as a third inline form.

## Decision

Each comment card owns its inline form selection (reply, edit or delete) and its
own instance counter. Forms on different comments are independent: opening,
closing, submitting or failing one leaves the others alone. A card has at most one
form open.

While a form is open, the comment's footer offers none of its actions; the open
form's Cancel and commit button are the only ways on. Closing the form brings the
actions back. Moving from one form to another on the same comment therefore goes
through closing the first.

Cancel is the reader's decision to discard. Escape closes a form only when closing
loses nothing: a reply with no text written, guest name included; an edit whose
text still matches the comment; or the delete confirmation. Otherwise, and always
while a submit or delete is in flight, Escape does nothing.

A completion may only close the form instance that started it, so a write that
lands after a newer form opened leaves the newer form and its input intact.

The selected form exists in the document only while it is selected, keyed by its
instance so each opening starts with fresh input and feedback. Closing removes it
in the same commit: there is no disclosure primitive, no retained outgoing
instance, no exit timer and no hidden copy that stays focusable or reachable.
Status messages, pending states included, render in the form from current state
instead of being retained for an exit.

Focus is explicit rather than delegated to a primitive. A reply or edit form
focuses its writing line in the commit that mounts it. The delete confirmation
focuses Cancel when it opens, and again after a failure, so a repeated Enter
deletes nothing. Cancel, Escape and a completed submit return focus to the footer
button that opened the form, which the footer renders again as a new node. A
completed deletion places no focus itself, because that button may no longer
exist; where focus belongs afterwards is the host's decision.

Shared timing keeps only what is still motion: the highlight fade's CSS duration
and its dwell. A delay before scrolling to a newly rendered page belongs to
navigation, not to motion.

## Alternatives and consequences

Leaving the other actions in place, as ADR-0017 did, lets one click replace a form
and its writing. Keeping each form's text in the card while another form opens
saves that writing but adds a restore path and a question of what kept edit text
means once the comment changes. Disabling the other actions while a form holds
text keeps them in sight but unexplained, and out of reach of the keyboard. Asking
before closing adds a dialog to an inline interaction. Keeping forms mounted and
hidden, with CSS or `<Activity mode="hidden">`, keeps text but also feedback and
hidden focusable nodes, which ADR-0017 removed.

Hiding the actions needs no knowledge of what a form holds: the card already knows
a form is open. The cost is one step to change course, Cancel or an Escape on an
empty form, and a footer that shrinks to its timestamp while a form is open. An
Escape that does nothing gives no feedback of its own; the form stays open with
Cancel in reach. Writing is still lost when its card unmounts (a page or sort
change, a collapsed thread), as with any in-memory input.

## Evidence and related decisions

- [Rendering reference: form feedback and submission](../reference/rendering.md#form-feedback-and-submission)
- [Styling reference: layout](../reference/styling.md#layout)
- [Comment card](../../../packages/thread-spool/src/react/ui/comments/card/CommentCard.tsx),
  [reply form](../../../packages/thread-spool/src/react/ui/forms/create/ReplyForm.tsx),
  [edit form](../../../packages/thread-spool/src/react/ui/forms/edit/EditForm.tsx) and
  [delete form](../../../packages/thread-spool/src/react/ui/forms/delete/DeleteForm.tsx)
- [Inline form lifecycle](https://github.com/icouldbreathe/thread-spool/issues/47)
- [In-memory comment input](0012-in-memory-comment-input.md)
- Superseded: [ADR-0017](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0017-inline-form-ownership-and-instant-rendering.md)
