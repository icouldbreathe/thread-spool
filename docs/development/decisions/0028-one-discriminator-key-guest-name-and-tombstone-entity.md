---
title: One discriminator key, a guest name on create and a tombstone entity
type: decision
id: ADR-0028
status: approved
date: "2026-12-12"
supersedes:
  - ADR-0021
superseded_by: null
---

# Decision 0028: One discriminator key, a guest name on create and a tombstone entity

## Status and scope

Approved on 2026-12-12. Carries forward
[ADR-0021](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0021-comment-domain-content-and-author-accounts.md) and changes three
things: every union in the public model tells its variants apart with `kind`; a
create draft carries an optional `guestName` instead of a draft author; and a
tombstone becomes a named entity inside a view, shaped like a comment's, instead of
fields placed directly on the node. Viewer permissions stay as decided in
[ADR-0027](0027-session-user-and-backend-viewer-permissions.md).

## Context

A union is a type with several shapes that tell themselves apart by one field. The
public model has three, and two of them use different fields.

- A comment node is `kind: "comment"` or `kind: "tombstone"`.
- A comment's author is `type: "guest"` or `type: "authenticated"`.
- A create draft's author is `type: "guest"`, with a display name, or
  `type: "authenticated"`, with nothing else.

The draft's authenticated variant says only that the person is signed in. The
backend already knows that from its session and, under ADR-0021, never trusts an
identity from the client, so it has to ignore the claim. If the claim and the
session disagree, such as a draft saying `authenticated` with no session, the
backend has to reject or ignore it. The only thing a backend cannot get from its
session is the name of a guest.

The two node variants are also built differently.

- A comment node is `{ kind, view, replies }`, with `view` holding the `Comment` and
  its `directReplyCount`.
- A tombstone node is `{ kind, id, parentId, directReplyCount, replies }`, with its
  identity and count directly on the node.

Code that needs only the reply count has to narrow on `kind` to find it. The
library does this in `ThreadNode`, and the same narrowing for the id repeats in the
feed, the reply list and the posted-reply code. A tombstone has no entity of its
own either, so there is no named type for "what is left of a comment".

## Decision

**Tombstones.** A tombstone is the structural placeholder left by a removed comment
that still has replies. It has an identity and nothing else of the comment: no
content, author or timestamps.

```ts
interface Tombstone { id: string; parentId: string | null }
interface TombstoneView { tombstone: Tombstone; directReplyCount: number }

type CommentNode =
  | { kind: "comment";   view: CommentView;   replies: ReplySlice | null }
  | { kind: "tombstone"; view: TombstoneView; replies: ReplySlice | null };
```

Both variants of a node are a `kind`, a `view` and `replies`, so the reply count is
`node.view.directReplyCount` whichever it is. Identity stays inside the entity, in
`comment.id` and `tombstone.id`, and is not repeated on the node. `Comment` and
`Tombstone` are separate types, each listing its own fields. The schemas share the
`id` and `parentId` definitions, so they are written once. `CommentView` and the
shape of a comment node are unchanged.

**One key.** The field that tells the variants of a union apart is `kind` in every
union of the public model. Authors become `kind: "guest"` and
`kind: "authenticated"`. The values are unchanged, and so are the shapes.

**A guest name, not a draft author.** `CommentCreateDraft` is

```ts
interface CommentCreateDraft {
  parentId: string | null;
  /** The name for a guest comment. Used only when nobody is signed in; ignored otherwise. */
  guestName?: string;
  body: { source: { value: string; mimeType: string } };
}
```

The draft author types and schemas (`CommentDraftAuthor`, `GuestDraftAuthor`,
`AuthenticatedDraftAuthor`) are removed. The form sends `guestName` only when it
shows the name field, which is when nobody is signed in and the host allows
guests. A signed-in submission sends none.

The backend takes the author from its session. With a session it ignores
`guestName`. Without one it accepts a guest comment named `guestName`, within the
host's allowed length, when guests are allowed, and refuses the write otherwise.
Guest email stays host or adapter input outside the model, as before.

### Comments and drafts

- `Comment` is a persisted domain entity with required `id`, nullable `parentId`,
  author, body, and creation timestamp; the update timestamp is optional.
- `CommentView` wraps a `Comment` with public discussion facts. Its
  `directReplyCount` is the server-authoritative count of immediate children.
  Neither type contains viewer permissions or moderator/supporter author roles.
- `Tombstone` and `TombstoneView` are their counterparts for a removed comment,
  decided above.
- `CommentCreateDraft` contains parent placement, an optional guest name and source
  body. `CommentUpdateDraft` contains only the source body. Neither impersonates a
  persisted comment, and there is no compatibility `CommentDraft` alias.
- The backend derives the author from the verified session and never from the
  request's claim of who is signed in.

### Authors

```ts
{
  kind: "authenticated";
  id: string;
  displayName: string;
  avatarUrl?: string;
  profiles?: { provider: string; handle: string; url?: string }[];
  tag?: string;
}
```

Guests are `{ kind: "guest"; displayName: string; avatarUrl?: string }`, with no
account `id`, `profiles` or `tag`.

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

The reasons for the carried-forward rules stay in
[ADR-0021](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0021-comment-domain-content-and-author-accounts.md), preserved as
history. What follows covers the three changes.

**Keeping `type` on authors.** It would save a rename, but the model would keep two
names for one idea. A reader has to remember which union uses which, and a new
union has no rule to follow. `kind` is the name nodes already use, and the author
values do not change.

**Keeping the draft author.** The schema would still say that a guest draft has a
name. But the authenticated variant carries nothing a backend can use, and a
server has to handle a draft that claims to be signed in when it is not.

**A required `guestName` that is empty when signed in.** Any placeholder value would
still be a claim the backend must ignore, and `""` fails the non-empty text rule.

**Flattening the author to one shape with an optional account.** The two shapes
share a display name and an avatar and differ by one group of fields, so a flat
shape is possible. Narrowing on `kind` makes a guest without an `id` impossible to
mistake for an account, and the ownership rule leans on it. The change would also
rewrite every consumer of an author, which this decision does not need.

**Leaving the tombstone's fields on the node.** Nothing changes for adapters, but the
two variants keep different shapes, and the count needs narrowing.

**Removing `CommentView`.** The node would hold the comment and the count directly,
which also makes the variants alike, at the cost of breaking every comment node. The
view is kept. A comment's own state, such as a locked or held comment recorded in
ADR-0027, would go on `Comment`, because a write returns a `Comment` and the person
who just posted must see that it is held. The view is for facts a read derives
across comments, as the reply count is. If more of those appear, the view groups
them, and the node does not collect loose fields beside `replies`.

**`id` and `parentId` on the node.** The id could be read without narrowing, but a
comment node would carry it twice, once on the node and once in `comment.id`, which a
write result needs. Nothing in the types keeps the two equal, so every adapter
would set both and a schema would need an extra check to reject a mismatch. The id
stays inside the entity, and the library reads it through a helper that narrows in
one place.

**`Comment` extending `Tombstone`.** It states that a tombstone is what is left of a
comment and writes the identity once. But `Comment` then reads as a kind of
tombstone, and a reader meets that before the comment's own fields. The types stay
separate and only the schemas share the two field definitions. A comment still
passes where only an identity is needed, because types are compared by shape.

**One key in the view for both entities.** A view with a single `item` field would
make the id read the same for both variants, but `view.item.author` after narrowing
reads worse than `view.comment.author`. The two names stay.

**Consequences.**

- Adapters send `kind` where they sent `type` on an author, and read `guestName`
  where they read `draft.author`. A tombstone's JSON changes from
  `{ kind, id, parentId, directReplyCount, replies }` to
  `{ kind, view: { tombstone: { id, parentId }, directReplyCount }, replies }`. Each
  of these breaks adapters, fixtures, the Supabase example and any server code that
  uses the exported schemas, along with the tests and docs that show them. A comment
  node is unchanged apart from its author's key, so an adapter that never returns a
  tombstone is unaffected by the third change.
- The rule that a guest comment needs a name moves from the draft's shape to the
  backend, so a backend must refuse a signed-out write with no `guestName`. The
  library's own form does not submit without a name.
- `guestName` is subject to the host's maximum display-name length, which the
  backend must also enforce.
- Cached values from before the change do not parse, so a host that persists them
  clears them.
- Adding a new author kind later, such as a bot, would be a breaking change for
  code that checks every case. This decision does not reserve one.
- Only the schema and the card's placeholder text in the library name a tombstone,
  so that part of the library change is small.
- `Tombstone` and `TombstoneView` are two new exported types. `Tombstone` does not
  carry the `Comment` prefix.
- A server that decodes a tombstone with the exported schema drops any other field of
  the comment it sends.
- Nothing outside the project uses the package yet.

## Evidence and related decisions

- [ADR-0021](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0021-comment-domain-content-and-author-accounts.md): the decision this
  record replaces
- [ADR-0027](0027-session-user-and-backend-viewer-permissions.md): the viewer and the
  recorded comment state, unchanged
- [Comment schema](../../../packages/thread-spool/src/core/models/comment.ts)
- [Draft schema](../../../packages/thread-spool/src/core/models/commentDraft.ts)
- [Comment tree schema](../../../packages/thread-spool/src/core/models/commentTree.ts)
- [Create form](../../../packages/thread-spool/src/react/ui/forms/create/useCreateForm.ts)
- [Comment node narrowing in the thread](../../../packages/thread-spool/src/react/ui/comments/thread/ThreadNode.tsx)
- [Model reference](../reference/comment-model.md)
