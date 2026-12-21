---
title: Session user, backend viewer and viewer permissions
type: decision
id: ADR-0027
status: approved
date: "2026-12-12"
supersedes:
  - ADR-0022
superseded_by: null
---

# Decision 0027: Session user, backend viewer and viewer permissions

## Status and scope

Approved on 2026-12-12. Carries forward
[ADR-0022](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0022-viewer-policy-authority-and-account-matching.md) and changes four
things: the host's session names its person a `user`, the adapter answers what a
viewer may do through a `Viewer`, that answer separates comment, reply, edit and
delete, and it is fetched per discussion. Host-locked discussions stay as decided
in [ADR-0025](0025-host-locked-discussions.md).

## Context

ADR-0022 fetches one `ViewerCommentPolicy` per session: a nullable `viewerId`, one
moderation flag and one edit window in seconds. It leaves four gaps.

- **Edit and delete share one rule.** `canEdit` and `canDelete` are always equal. A
  moderator who may delete but not rewrite other people's words, or an author who
  may delete at any time but edit only for a few minutes, cannot be expressed.
- **Nothing gates comment or reply per viewer.** Only the host's `locked` prop,
  which covers the whole discussion, can shut the forms. A muted viewer, or a
  discussion where readers ask and only staff answer, cannot be expressed.
- **The policy is not discussion-scoped.** The adapter call takes no discussion, so
  a person cannot moderate one discussion and not another.
- **One word names two things.** `session.viewer` is the host's signed-in person,
  with a name and an avatar. `viewerId` and the policy name the backend's account
  for that person. They come from different systems and can disagree.

Comment systems that expose a viewer's rights do so as separate flags for edit,
delete and reply, and usually on each object, because their reads are per viewer.
Thread Spool's comment data is public and cached once per discussion, which
ADR-0022 keeps.

## Decision

**Two sources, two names.** `ThreadSpoolSession` holds `user: ThreadSpoolUser | null`,
replacing `viewer: ThreadSpoolViewer | null`. It is who is signed in at the host,
as an identity provider describes them: a display name and an avatar. It drives
the displayed sign-in state and the composer's avatar, is available at once, and
never affects permissions. `sessionKey` and the sign-in callbacks are unchanged.

The adapter's `getViewer({ discussionId, signal })` replaces
`getViewerCommentPolicy` and resolves with a `Viewer`: who this person is to the
comment backend, and what they may do in this discussion.

```ts
interface Viewer {
  /** The account `id` the backend puts on this person's comments; null when not signed in. */
  id: string | null;
  permissions: {
    canComment: boolean; // start a root comment
    canReply: boolean;
    canEditOwn: boolean;
    canEditAny: boolean;
    canDeleteOwn: boolean;
    canDeleteAny: boolean;
  };
  /** Time limits on the own permissions, in seconds after posting. Omitted means no limit. */
  limits?: {
    editOwnWithinSeconds?: number;
    deleteOwnWithinSeconds?: number;
  };
}
```

A limit is ignored while its permission is false. `canEditAny` and `canDeleteAny`
replace the moderation flag; they are independent.

**Caching.** The viewer is fetched separately from comments and cached by session
key and discussion ID with configurable freshness. The lifecycle is ADR-0022's:
a still-fresh key reuses the viewer, a stale one may refetch within the session,
explicit error recovery refetches it, and the host supplies a new session key
when authentication or capabilities change. Comment queries stay independent of
the viewer.

**Affordances.** `getCommentAffordances(comment, viewer, now)` returns
`{ canEdit, canDelete, canReply }`, and is exported for a server to apply the same
rule to a write.

- `canEdit` is `canEditAny`, or the comment's author is the viewer, `canEditOwn`
  is set and the comment is within `editOwnWithinSeconds`. `canDelete` is the same
  with the delete values.
- The author is the viewer when the comment has an authenticated author whose
  account `id` equals the viewer's `id`.
- `canReply` is `permissions.canReply`. The form for a root comment follows
  `canComment`.
- The interface refreshes at the next limit expiry so a control disappears without
  an unrelated render.

**Loading and failure.** While the viewer loads or its fetch fails, the root form
and Reply are offered and edit and delete are not. Those controls would otherwise
wait on a second request, and the backend refuses what the viewer may not do.

**Locks.** The host's `locked` prop is unchanged. A locked discussion offers no
new comment or reply whatever the viewer's permissions say, and either one can
withhold them.

**Authority.** These values only decide what the interface offers. The backend
revalidates identity, ownership, moderation, limits, thread state, anonymous
submissions and rate limits on every write, and an adapter may compute the viewer
from its own session or token claims without a network request. Host identity
providers, tokens and authentication flows stay outside the library.

## Alternatives and consequences

**Permissions on the session user.** The host would pass them with the name and
avatar, so there would be no second request. An identity provider such as GitHub
holds no comment rules, and the host would have to mirror the backend's. The
provider's account id may differ from the id on the backend's comments, rights
differ by discussion, and they change within a session. Where a host has claims,
its adapter can resolve `getViewer` from them at once.

**Permission flags on each comment.** This is the usual shape elsewhere, and it
could express a locked thread per comment. It makes comment data specific to a
viewer, so the cache would need the session key and a sign-in would refetch every
page. Per-comment state is recorded below as a later decision.

**Backend-computed booleans without limits.** The library would not carry the time
arithmetic. A control would then outlive its window until the next refetch.
Refetching after a rejected write would limit that, at the cost of offering a
control that fails. Limits in seconds let the interface expire a control exactly.

**Other shapes.** Grouping by action gives edit and delete a scope and a limit that
comment and reply do not have, so the groups would differ in shape. A flat list
puts each limit beside unrelated booleans. Grouping by kind gives one type per
group: yes and no values in `permissions`, numbers in `limits`. Comment and reply
stay separate because a discussion may take questions and reserve answers.

**Consequences.** The client keeps the time arithmetic and compares a server
timestamp with its own clock, so a skewed clock shows or hides a control wrongly;
the backend still decides. The rename and the new adapter call are breaking for
hosts, adapters, fixtures and the Supabase example. Nothing outside the project
uses the package yet.

**Recorded, not decided.** A comment's own state, such as a locked thread or one
held for approval, is a separate fact from a viewer's permissions and would travel
on the comment. A held comment is also visible only to some viewers, so comment
queries would need the session. Neither is modeled, and no field is reserved.

## Evidence and related decisions

- [ADR-0022](https://github.com/icouldbreathe/thread-spool/blob/1a61058ddb5891c2d9d7493e299daee0584ea3c0/docs/development/decisions/0022-viewer-policy-authority-and-account-matching.md): the decision
  this record replaces
- [ADR-0025](0025-host-locked-discussions.md): the lock prop, unchanged
- [ADR-0023](0023-theme-tokens-colour-schemes-and-avatar-shades.md): names
  `session.viewer.avatarUrl` for the composer, now `session.user.avatarUrl`
- [Policy calculation](../../../packages/thread-spool/src/core/policy.ts)
- [Affordance expiry handling](../../../packages/thread-spool/src/react/client/hooks/useCommentAffordances.ts)
- [Session type](../../../packages/thread-spool/src/core/session.ts)
- Per-viewer flags elsewhere:
  [Google Drive capabilities](https://developers.google.com/workspace/drive/api/reference/rest/v3/files),
  [GitHub GraphQL viewer fields](https://docs.github.com/en/graphql/reference/discussions),
  [Discourse post guardian](https://rubydoc.info/github/discourse/discourse/PostGuardian)
