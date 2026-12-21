---
title: Host-locked discussions
type: decision
id: ADR-0025
status: approved
date: "2026-12-10"
---

# Decision 0025: Host-locked discussions

## Status and scope

Approved on 2026-12-10. Covers how the interface learns that a discussion takes
no new comments, and what that stops.

## Context

A host may close a discussion while keeping its comments readable, for example
from an article's metadata. A backend could already refuse the writes, but the
interface still offered them, so a reader learned of the lock only after writing.

## Decision

`ThreadSpool` takes an optional `locked` prop. A locked discussion offers no new
comments or replies: the comment form is shut and says why, no Reply is offered,
and text already written is kept. Reading, editing, deleting and signing in are
unaffected.

The prop decides only what the interface offers. The backend remains the
authority and refuses the writes. The host owns who may post: it can leave the
prop unset for a moderator.

## Alternatives and consequences

A field on the adapter's root page would keep the lock with the backend that
enforces it. It would arrive only after the first load, so the comment form would
have to wait, and a lock set mid-session would go unnoticed until a refetch.
Root pages are shared across viewers, so exempting moderators would also need
the library to decide it. The field can be added beside the prop without
breaking an adapter or a host.

With the prop, the host keeps its own lock and the backend's in step. A host
that sets only the prop has closed nothing.

Stopping edits and deletes too would freeze the discussion, but would stop
authors from withdrawing their own words.

## Evidence and related decisions

- [Locked discussions](../reference/comment-model.md#locked-discussions)
- [ADR-0022](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0022-viewer-policy-authority-and-account-matching.md): the mutation
  endpoint rejects locked discussions
