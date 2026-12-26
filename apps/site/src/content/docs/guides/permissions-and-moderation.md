---
title: Permissions and moderation
description: Decide who may post, edit and delete, and let moderators step in.
---

This guide shows how to set who may post, edit and delete, and how to give moderators
more power. Every rule lives in one place: the viewer that your adapter's `getViewer`
returns. [Authors and permissions](/concepts/authors-and-permissions/) explains what
the viewer is and how it differs from the session. Read it first if the viewer is new to you.

One rule comes before the rest. **The interface only offers what the viewer may do.
Your backend must still refuse everything else.** Anyone can call your backend without
the interface, and a viewer the browser holds can be out of date. The last section
shows how to apply the same rules on your server.

## Decide who may post

Two things decide whether someone may start a comment or reply: whether guests are
allowed, and what the viewer says.

### Guests

Guests are off by default. A visitor who is not signed in sees a shut form that reads
"Sign in to post", and Reply is hidden. To let them post under a name they type, turn
on `allowAnonymous` in the `config` prop:

```tsx
<ThreadSpool adapter={adapter} discussionId="my-page" config={{ allowAnonymous: true }} />
```

This only changes the form. Your backend decides whether to accept a guest
comment, so `create` must still check that guests are allowed and that the name is
valid. `maxDisplayNameLength` limits a guest's name. See
[Who can post](/reference/configuration/#who-can-post) for the options.

### Accounts

For people who sign in, the viewer decides. `canComment` allows a top-level comment and
`canReply` allows a reply. Set either to `false` and the form or Reply is shut for that
person. The form says "You can’t comment in this discussion", or "You can’t reply in
this discussion" for a reply form that was already open.

Most sites need three answers from `getViewer`: one for a guest, one for a signed-in
member and one for a moderator. `id` is the account id your backend puts on that
person's comments.

```ts
import type { Viewer } from "@icouldbreathe/thread-spool";

// A guest: not signed in. They may post, but own nothing they can change.
const guest: Viewer = {
  id: null,
  permissions: {
    canComment: true,
    canReply: true,
    canEditOwn: false,
    canEditAny: false,
    canDeleteOwn: false,
    canDeleteAny: false,
  },
};

// A signed-in member: may change their own comments, for 15 minutes.
const member: Viewer = {
  id: "3f9a1c2e-5b7d-4e10-9c44-0a1b2c3d4e5f",
  permissions: {
    canComment: true,
    canReply: true,
    canEditOwn: true,
    canEditAny: false,
    canDeleteOwn: true,
    canDeleteAny: false,
  },
  limits: { editOwnWithinSeconds: 900, deleteOwnWithinSeconds: 900 },
};

// A moderator: a member who may also delete anyone's comment.
const moderator: Viewer = {
  id: "9b2e7f10-8c3a-4d55-a1f6-6e4b0c9d2a71",
  permissions: {
    canComment: true,
    canReply: true,
    canEditOwn: true,
    canEditAny: false,
    canDeleteOwn: true,
    canDeleteAny: true,
  },
};
```

A guest has `canEditOwn: false` because a guest comment has no account behind it. The
library cannot tell which guest wrote it, so nobody can be its owner.

`getViewer` receives the `discussionId` and picks one of these from the request's
verified sign-in. `getUser` and `isModerator` are your own code. Replace the `id` in
each object above with the real account id:

```ts
// Used by `getViewer` here and by your server's write checks further down.
async function viewerFor(user: { id: string } | null, discussionId: string): Promise<Viewer> {
  if (!user) return guest;
  return (await isModerator(user.id, discussionId))
    ? { ...moderator, id: user.id }
    : { ...member, id: user.id };
}

// In the adapter:
async getViewer({ discussionId, signal }) {
  return viewerFor(await getUser(signal), discussionId); // from your session, not the browser's say-so
},
```

[The viewer](/guides/writing-an-adapter/#the-viewer) in the adapter guide describes
the method in full.

The viewer is cached for `viewerCacheTimeMs`, five minutes by default. When someone
signs in or out, or their rights change, change `session.sessionKey` and the library
asks for the viewer again. Until then, the interface may show controls that no longer
apply.

## Set edit and delete windows

`limits` closes editing or deleting a set time after posting. The values
are in seconds, and leaving one out means no limit:

```ts
limits: { editOwnWithinSeconds: 900, deleteOwnWithinSeconds: 3600 }
```

With these, a member may edit for 15 minutes and delete for an hour. These rules apply:

- A limit applies only while its own permission is `true`. `editOwnWithinSeconds` does
  nothing when `canEditOwn` is `false`.
- A limit never applies to `canEditAny` or `canDeleteAny`. A moderator can act on a
  comment of any age.
- The deadline is inclusive. A comment exactly 900 seconds old can still be edited.
- The interface removes Edit or Delete when the time runs out, even if the page stays
  open. It compares your server's timestamp with the browser's clock, so a wrong clock
  can show or hide a control early or late. The backend's check decides.

## Add moderators

The library has no moderator role. A moderator is a viewer with `canEditAny` or
`canDeleteAny`. The interface draws no moderator mark. A moderator just sees Edit or Delete
on other people's comments.

Choose how much moderators may do:

- **Delete only (`canDeleteAny`)** lets a moderator remove a comment. The author's
  words stay as they wrote them.
- **Edit as well (`canEditAny`)** lets a moderator change the text, for example to
  remove a single link.

Moderator rights come from your own data, not from the browser. Keep the list of
moderators where visitors cannot change it, such as a role in your database or a claim
in the verified token. The
[Supabase guide](/guides/extending-the-supabase-example/) outlines this for its
example.

### Per-discussion rights

`getViewer` is called with the `discussionId`, so one person can moderate one
discussion and not another. The `isModerator(user.id, discussionId)` check above
decides it: a forum may make someone a moderator of their own thread only, and
a site with one moderator team ignores the id. Each discussion on a page reads its own
viewer, so two discussions on the same page can treat the same person differently.

## Lock a discussion

The `locked` prop closes a discussion to new comments:

```tsx
<ThreadSpool adapter={adapter} discussionId={article.id} locked={article.commentsClosed} />
```

A locked discussion shows "This discussion is locked" in place of the form, hides
Reply, and does not invite a first comment to an empty discussion. A reply form that is
already open stays, with its text, and is shut. Locking changes nothing else: people
still read comments, and Edit and Delete still follow the viewer. The prop takes effect
as soon as it changes.

To let moderators post in a locked discussion, pass `locked={false}` to them. The prop
belongs to your page, so your app must know that the reader is a moderator. Your
backend must allow their writes too.

The adapter is not told about `locked`. The prop only changes what the interface
offers, so your backend needs its own record of which discussions are locked and must
refuse writes to them. When you close a discussion, update the prop and that record.

## Apply the same rules on your server

Everything above shapes what the interface offers. To enforce the rules, check each
write on your server. `@icouldbreathe/thread-spool/schema` exports `getCommentAffordances`, the
rule the interface itself uses to decide whether Edit, Delete and Reply are offered:

```ts
import {
  commentUpdateDraftSchema,
  getCommentAffordances,
} from "@icouldbreathe/thread-spool/schema";

export async function PATCH(request: Request): Promise<Response> {
  const user = await getVerifiedUser(request); // your own sign-in check
  const viewer = await viewerFor(user, discussionId); // the function from above
  const storedComment = await loadComment(discussionId, commentId); // from your database
  if (!storedComment) return new Response(null, { status: 404 });

  if (!getCommentAffordances(storedComment, viewer).canEdit) {
    return new Response(null, { status: 403 });
  }

  const draft = commentUpdateDraftSchema.safeParse(await request.json().catch(() => null));
  if (!draft.success) return new Response(null, { status: 400 });

  const comment = await saveComment(commentId, draft.data); // to your database
  return Response.json({ comment });
}
```

`getCommentAffordances(comment, viewer, now?)` needs the stored comment's author and
`timestamps.createdAt`, and the viewer. It returns `canEdit`, `canDelete` and
`canReply`. Build the viewer from your server's own session, never from the request,
and share the function with `getViewer` so the two cannot drift apart. In the example,
`getVerifiedUser`, `loadComment`, `saveComment`, `discussionId` and `commentId` stand for
your own code and the request's values. `loadComment` returns nothing when the comment is
not in that discussion.

The function covers editing, deleting and replying only. Your server must also check
these:

- **A new comment or reply** needs `viewer.permissions.canComment` or `canReply`. Also
  check that the person is signed in, or that guests are allowed and the name is valid.
- **A locked discussion** takes no new comments or replies, whatever the viewer says.
- **The comment belongs to the discussion in the request.** `update` and `delete` get a
  discussion id and a comment id from the browser, so confirm they match.
- **The draft's shape and size.** `commentCreateDraftSchema` and
  `commentUpdateDraftSchema` check the shape and drop unknown fields. Length limits, text
  that is only whitespace and accepted MIME types are yours to check.

If your database enforces rules itself, such as row-level security, you can put these
rules there instead.

When the server refuses, the adapter should throw `ThreadSpoolError("forbidden")` for
a viewer who lacks the permission, or `"unauthenticated"` when sign-in is needed. See
[Errors](/guides/writing-an-adapter/#errors).

## Next steps

- [Authors and permissions](/concepts/authors-and-permissions/) explains how the
  session, the viewer and the author differ.
- [Writing an adapter](/guides/writing-an-adapter/) shows `getViewer` in a full adapter.
- [Extending the Supabase example](/guides/extending-the-supabase-example/) outlines
  moderators and accounts for a real backend.
