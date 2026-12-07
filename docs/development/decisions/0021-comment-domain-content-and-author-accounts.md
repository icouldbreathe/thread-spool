---
title: Comment domain, content representation and author accounts
type: decision
id: ADR-0021
status: approved
date: "2026-12-07"
supersedes:
  - ADR-0002
superseded_by: null
---

# Decision 0021: Comment domain, content representation and author accounts

## Status and scope

Approved on 2026-12-07. Carries forward
[ADR-0002](0002-comment-domain-and-content.md) and changes how authenticated
authors and the discussion owner are identified, and what the library knows about
sign-in providers. Viewer policy and pagination/mutation behavior are decided
separately.

## Context

The legacy payload mixed persisted content, viewer-specific permissions and
transport conventions. Such objects cannot safely serve as viewer-independent
cache entries, and composing a comment should not require invented persisted
fields.

ADR-0002 identified an authenticated author by a `(provider, id)` pair. The same
pair also named the sign-in provider in comment headers and supplied the displayed
handle. A backend that stores its own account ids then has to report itself as the
provider and show an opaque id as a handle. Naming the real sign-in provider
instead would let the matching key change with the sign-in method, and an account
can link several.

## Decision

### Comments and drafts

- `Comment` is a persisted domain entity with required `id`, nullable `parentId`,
  author, body, and creation timestamp; the update timestamp is optional.
- `CommentView` wraps a `Comment` with public discussion facts. Its
  `directReplyCount` is the server-authoritative count of immediate children.
  Neither type contains viewer permissions or moderator/supporter author roles.
- `CommentCreateDraft` contains parent placement, draft author and source body.
  `CommentUpdateDraft` contains only the source body. Neither impersonates a
  persisted comment, and there is no compatibility `CommentDraft` alias.
- Authenticated draft authors identify their authentication state, not an
  asserted identity. The backend derives the author from the verified session.
  Guest creation supplies a display name; guest email remains host or
  adapter-specific private input, outside the public comment/draft model.

### Authors

An authenticated author has an account `id`, a display name, an optional avatar
URL and optional `signIn` details:

```ts
{
  type: "authenticated";
  id: string;
  displayName: string;
  avatarUrl?: string;
  signIn?: {
    provider: string;
    handle?: string;
    profileUrl?: string;
  };
}
```

Guests have a display name and no account `id` or `signIn`.

The `id` names the account in the backend that serves the adapter:

- It is unique among that backend's accounts without any further qualifier, and it
  does not change when the account links a sign-in provider or is renamed.
- It is public data. It is never an email address or another private value, and it
  need not be readable.
- Ownership and discussion-owner matching use only this `id`.

`signIn` describes how the author signed in, for display only:

- It is never compared. A backend with nothing to report omits it.
- `provider` names the sign-in provider, such as `github` or `email`, never the
  backend that offers it.
- It records the sign-in used to post the comment and is not rewritten when the
  account later signs in another way.
- `handle` is the public name of the account at that provider. It is omitted where
  there is none, as for an email sign-in, and is never an email address.
- The backend derives these values from the verified session and the provider's
  account records, never from the client request or from data the user can edit.

The host names each provider and supplies its logo, keyed by `provider`; the
library knows none. Handles and profile URLs come from the adapter; the library
derives neither.

### Discussion owner

The host may supply the account `id` of the discussion owner for any discussion
resource. Matching authors receive the discussion-author distinction; omission
means no such badge. Discussion authorship does not imply moderation capability.
The package models no additional author-role badges.

### Content and transport

- Body source and optional rendered content carry MIME types. Source remains
  editable; rendered content is backend-sanitized HTML. If rendered content is
  absent, display source as literal text. The backend owns sanitization, and
  presentation replacement does not transfer that responsibility to the library.
- Sign-in providers and MIME types are extensible strings. Draft submission MIME
  type is host-configurable, defaulting to `text/markdown`.
- Adapters normalize legacy transport before values enter caches or UI. The
  legacy `total_replies` maps to `directReplyCount`; legacy `is_author` does not
  define discussion authorship. The incomplete legacy payload must not weaken
  required v2 data or become the public model.

## Alternatives and consequences

A single transport-shaped comment would reduce mapping but mix incompatible
lifecycles and viewer-specific data. Optional persisted fields on drafts would
hide invalid states. The separate types require explicit adapter mapping.

Keeping the `(provider, id)` pair and adding a handle is a smaller change, but the
backend would have to pin one provider to each account, and the id of an email
sign-in would still be the backend's own. Putting `provider`, `handle` and
`profileUrl` directly on the author would allow a handle without its provider and
would not show which fields are only for display.

A backend that draws accounts from several user systems must make their ids unique
itself. A host needs the account `id` to mark the discussion owner; a provider
handle does not do. One person's comments can carry different provider marks. A
stored handle or profile URL can go stale when the account is renamed at the
provider.

Stored `(provider, id)` pairs do not match the new model. The library supplies no
compatibility mapping; each backend converts or discards its own data.

Keep the domain independent of React, other framework clients, backend DTOs
and caching implementations. Changes to these model choices require a new
decision; the [model reference](../reference/comment-model.md) describes concrete
interfaces.

## Evidence

- [Previous model decision](0002-comment-domain-and-content.md)
- [Sign-in provider task](https://github.com/icouldbreathe/thread-spool/issues/53)
- [OpenID Connect claim stability](https://openid.net/specs/openid-connect-core-1_0.html#ClaimStability):
  names, usernames and email addresses do not identify a user
- [Domain types](../../../packages/thread-spool/src/core/types/index.ts)
- [Content rendering](../../../packages/thread-spool/src/react/ui/comments/card/DefaultCommentContent.tsx)
- [Integration contract](../reference/integration.md)
