---
title: In-memory unfinished comment input
type: decision
id: ADR-0012
status: approved
date: "2026-10-28"
supersedes:
  - ADR-0010
superseded_by: null
---

# Decision 0012: In-memory unfinished comment input

## Status and scope

Approved on 2026-10-28. This supersedes
[ADR-0010](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0010-draft-persistence.md) in full. It concerns unfinished form
input, not the submission draft types defined by
[ADR-0002](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0002-comment-domain-and-content.md) or backend comment persistence.

## Context

Persistent drafts require storage, restoration, retention and cleanup behavior,
configuration, and handling of unavailable or invalid stored data. A concrete
need for recovering unfinished input across reloads has not been established
to justify that complexity.

## Decision

Keep unfinished main-comment, reply and edit input in memory. Remove browser
draft persistence and its configuration and supporting code. Do not replace it
with another storage mechanism or retain an optional persistence path.

Reconsider persistence when a concrete use case justifies its retention behavior
and additional complexity.

## Alternatives and consequences

- **In-memory input (chosen):** supports ordinary form use without a storage
  lifecycle. Reloading or unmounting a form loses its unfinished input.
- **Persistent browser storage:** can recover input after reload or accidental
  closure, but requires retention, restoration, cleanup and failure handling
  without an established need for that capability.
- **Session storage or optional persistence:** changes retention or availability
  while keeping the storage lifecycle and its complexity.

Existing saved entries are no longer read or maintained. Removing persistence
does not remove ordinary form input or change the domain submission types.

## References

- [ADR-0010: Browser draft persistence](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0010-draft-persistence.md)
- [ADR-0002: Comment domain and content](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0002-comment-domain-and-content.md)
