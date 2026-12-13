---
title: Comment domain, content representation and author accounts
type: decision
id: ADR-0021
status: superseded
date: "2026-12-07"
supersedes:
  - ADR-0002
superseded_by:
  - ADR-0028
---

# Decision 0021: Comment domain, content representation and author accounts

Superseded on 2026-12-12 by
[ADR-0028](0028-one-discriminator-key-guest-name-and-tombstone-entity.md).
The original decision and rationale below are preserved as history.

## Status and scope

Approved on 2026-12-07. Carries forward
[ADR-0002](0002-comment-domain-and-content.md) and changes how authenticated
authors and the discussion owner are identified, what else an author carries and
what comment headers show about one. Viewer policy and pagination/mutation
behavior are decided separately.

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

A session also need not say which provider started it. Marking each comment with
the provider used to post it would make one person's comments read as different
people's. A provider mark also cannot tell two namesakes apart: everyone using that
provider has the same one.

Readers need to know that an author is signed in, which comments are by the same
account, and where that account can be checked elsewhere. How the author signed in
answers none of these.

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

```ts
{
  type: "authenticated";
  id: string;
  displayName: string;
  avatarUrl?: string;
  profiles?: { provider: string; handle: string; url?: string }[];
  tag?: string;
}
```

Guests have a display name and no account `id`, `profiles` or `tag`.

The `id` names the account in the backend that serves the adapter:

- It is unique among that backend's accounts without any further qualifier, and it
  does not change when the account links a sign-in provider or is renamed.
- It is public data. It is never an email address or another private value, and it
  need not be readable.
- Ownership and discussion-owner matching use only this `id`.

A profile is a public account the author holds with a provider:

- `provider` names that provider, such as `github`, never the backend that serves
  the adapter. `handle` is the public name there and is never an email address.
- A sign-in with no public name, such as an email address, gives no profile.
- The backend takes profiles from the provider's account records, never from the
  client request or from data the user can edit.
- Profiles do not depend on how the author signed in, and the model does not record
  that.

`tag` is text the backend chooses to tell this account apart from others.

A backend sends an account's current display name, picture, profiles and tag with
every one of its comments, earlier ones included. The library compares none of
them.

### What comment headers show

- Every authenticated author has one signed-in mark, named "Signed in", whatever
  they signed in with. It says that they signed in, not that anyone checked who
  they are.
- Below the name are the author's profiles, in the order sent. Each is led by its
  provider's icon, or by a globe where the host supplies none, and links to its
  `url` when there is one.
- Where no profile is shown, there is a tag instead: the backend's `tag`, otherwise
  one the library generates.
- Guests have no mark, profile or tag.

The generated tag is `#adjective-animal`, such as `#cozy-otter`:

- It comes from the account `id` alone, so an account has the same tag everywhere,
  on the server and in the browser.
- The library owns two lists of 64 neutral, friendly English words, none longer
  than five letters. Changing the lists or how a tag is chosen changes people's
  tags and is a breaking change.
- It is named "Automatic nickname", is not a link, and is neither unique nor proof
  of anything.

Hosts may:

- hide the signed-in mark, or give their own icon for it (`showSignedInMark`,
  `signedInMarkUrl`);
- show every profile, the default, only the first, or none (`profiles`);
- turn off the generated tag (`showGeneratedTag`). A tag the backend sends still
  shows;
- name each provider and supply its icon, keyed by `provider`
  (`identityProviders`).

The library knows no providers, ships no provider logos and requests none that the
host did not name.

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
- Providers and MIME types are extensible strings. Draft submission MIME type is
  host-configurable, defaulting to `text/markdown`.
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
sign-in would still be the backend's own.

Recording the sign-in used for each comment never adds anything to earlier
comments, but makes one account look like several. Showing only the sign-in an
account was created with is consistent, but hides profiles linked later. A tag of
random characters is shorter and needs no language, but reads as technical. Unique
usernames tell people apart reliably, but every backend would have to manage them.
Logos shipped with the library would save hosts a step, at the cost of upkeep and
other companies' brand rules. An `@` before a handle is familiar, but several in a
row read oddly, and the same handle twice reads as a mistake. Naming each provider
in words tells them apart, but makes a long, busy line.

A profile that an account links appears on its earlier comments too. Authors may
not expect that, so a host should tell them, and a backend that wants consent sends
only the profiles an author chose. A backend has to keep these values with the
account, or update its comments. Comments a browser already holds keep the old
values until they are fetched again.

Providers without an icon all get the globe, so the same handle at two of them
looks alike; only the link and the profile's description differ. Two accounts can
generate the same tag. A host that needs other words or another language sends
`tag` or turns the generated one off.

A backend that draws accounts from several user systems must make their ids unique
itself. A host needs the account `id` to mark the discussion owner; a provider
handle does not do.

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
- [W3C Privacy Principles](https://www.w3.org/TR/privacy-principles/): people
  should be able to expect and control being recognized across contexts
- [Domain types](../../../packages/thread-spool/src/core/types/index.ts)
- [Content rendering](../../../packages/thread-spool/src/react/ui/comments/card/DefaultCommentContent.tsx)
- [Integration contract](../reference/integration.md)
