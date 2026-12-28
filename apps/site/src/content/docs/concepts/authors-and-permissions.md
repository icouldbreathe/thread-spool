---
title: Authors and permissions
description: Guests and accounts, and how the session, the viewer and the discussion owner differ.
---

Four ideas are easy to mix up: the author of a comment, the session, the viewer and
the discussion owner. Each answers a different question and comes from a different
place.

| Name                 | Question it answers                         | Where it comes from                             | What it drives                                           |
| -------------------- | ------------------------------------------- | ----------------------------------------------- | -------------------------------------------------------- |
| **Author**           | Who wrote this comment?                     | Your backend, on each comment                   | The name, picture and marks in the comment's header      |
| **Session**          | Who does your sign-in system say is here?   | Your app, through the `session` prop            | The "Commenting as" line and the sign-in and out buttons |
| **Viewer**           | What may this person do in this discussion? | Your backend, through the adapter's `getViewer` | The comment form, Reply, Edit and Delete                 |
| **Discussion owner** | Who owns the page the discussion sits on?   | Your app, through the `discussionOwnerId` prop  | The "Author" mark                                        |

## Authors: guests and signed-in people

Every comment carries an author, who is either a guest or a signed-in person.

A **guest** has a display name and, optionally, a picture. That is all. A guest has no
account, so nothing links two guest comments to the same person. The library cannot
check whether a guest owns a comment.

A **signed-in author** has an account in your backend. Each comment carries:

- `id`: the account's id in the backend that serves your adapter.
- `displayName` and `avatarUrl`: what the person chose.
- `profiles` (optional): public accounts they hold elsewhere, such as a GitHub handle.
- `tag` (optional): short text that tells two accounts apart.

The `id` matters most. The library compares it and nothing else, to decide whether a
comment is the viewer's own and whether the discussion owner wrote it. It is never
shown. Keep it the same when the person renames their account or links another
sign-in provider. It travels with public comment data, so it must be safe to publish.
Do not use an email address.

A reader sees only what the header shows:

| Shown                      | What it tells a reader                                           |
| -------------------------- | ---------------------------------------------------------------- |
| Display name, picture      | What the person chose. Anyone can copy them.                     |
| "Signed in" mark           | They signed in. Nobody checked who they are.                     |
| Profile                    | The account is connected to that account at that provider.       |
| Tag, such as `#cozy-otter` | Helps tell accounts apart. Two can share one; it proves nothing. |

Where an author has no profile to show and your backend sent no `tag`, the library
makes one from the account id, unless `showGeneratedTag` is `false`. The
[configuration reference](/reference/configuration/) lists the options that change
which of these parts appear.

Your backend takes the author from the verified sign-in, not from the request. A draft
from the browser names no author. For a guest it carries only the name they typed.
Your backend ignores that name when someone is signed in.

## The session: who is signed in

The session is the `session` prop: the signed-in person's name and picture, a
`sessionKey`, and optional `onSignIn` and `onSignOut` callbacks.

```tsx
<ThreadSpool
  adapter={adapter}
  discussionId="my-page"
  session={{
    sessionKey: user?.id ?? null,
    user: user ? { displayName: user.name, avatarUrl: user.avatar } : null,
    onSignIn: () => signIn(),
    onSignOut: () => signOut(),
  }}
/>
```

The library does no signing in. OAuth, one-time codes and redirects are yours. The
session tells the interface what to draw. A signed-in person gets a "Commenting as"
line, with a sign-out button when `onSignOut` is set. A signed-out visitor gets a
sign-in button when `onSignIn` is set. The session also decides which form a
signed-out visitor sees. With `allowAnonymous` on, the form has a name field. With it
off, the form reads "Sign in to post" and Reply is hidden, even if the viewer's
permissions allow replies.

The session grants nothing. A name in `session.user` does not let anyone edit or
delete, and your backend takes the account from its own verified sign-in. The session
is also separate from the author. The library does not copy its name onto comments or
compare it with the name on a comment.

`sessionKey` has one job: it tells the library that the session changed. Change it on
sign-in, sign-out and whenever someone's permissions change. The library then reads the
viewer stored under the new key. If it has none that is still fresh, it asks the
backend. It does not refetch the comments.

## The viewer: what they may do

The viewer is your backend's answer to one question: what may this person do in this
discussion? The adapter's `getViewer` returns it, and the library keeps it separately
from the comments.

```ts
{
  id: "3f9a1c2e-5b7d-4e10-9c44-0a1b2c3d4e5f", // null when nobody is signed in
  permissions: {
    canComment: true,
    canReply: true,
    canEditOwn: true,
    canEditAny: false,
    canDeleteOwn: true,
    canDeleteAny: false,
  },
  limits: { editOwnWithinSeconds: 900 }, // optional
}
```

The viewer's `id` is the account id your backend puts on that person's comments. The
library compares it with each author's `id` to find the comments that are theirs. It
can differ from the id your identity provider uses, so the session cannot do this job.

The interface follows the viewer:

- **The comment form** follows `canComment`. Without it, the form is shut and reads
  "You can’t comment in this discussion".
- **Reply** follows `canReply`.
- **Edit and Delete** appear on a comment in two cases. The viewer holds `canEditAny`
  or `canDeleteAny`. Or the comment is theirs, they hold `canEditOwn` or
  `canDeleteOwn`, and any `limits` time has not run out.
- **While the viewer loads, or if it fails to load,** the form and Reply are offered
  and Edit and Delete are hidden. An edit or delete form that a signed-in reader already
  has open stays usable, so renewing a session doesn't interrupt it. The backend refuses
  anything the person may not do.

To write `getViewer`, see [The viewer](/guides/writing-an-adapter/#the-viewer) in the
adapter guide.

### One discussion, three readers

The same discussion answers differently for each reader. Assume `allowAnonymous` is on
and a signed-in person, Sam, wrote the first comment.

| Reader                   | Session       | Viewer                              | What they see on Sam's comment        |
| ------------------------ | ------------- | ----------------------------------- | ------------------------------------- |
| A visitor, not signed in | No user       | `id: null`; may comment and reply   | No Edit or Delete                     |
| Sam, signed in           | Sam           | Sam's `id`; may edit and delete own | Edit and Delete, until any limit ends |
| A moderator, signed in   | The moderator | Own `id`; `canDeleteAny`            | Delete, but not Edit                  |

The moderator's session looks like any other. Only their viewer differs. To make
someone a moderator, change what `getViewer` returns for them.

## The discussion owner and the "Author" mark

A discussion usually belongs to something: an article, a page, a project. The
**discussion owner** is whoever owns that thing. Pass their account id, as your backend
puts it on their comments, as `discussionOwnerId`:

```tsx
<ThreadSpool
  adapter={adapter}
  discussionId={article.id}
  discussionOwnerId={article.authorAccountId}
/>
```

A comment by a signed-in author with that `id` gets an "Author" mark under their name.
Guests never get it, since they have no id. A provider handle does not match either.
Only the account id does. Without the prop, no comment is marked.
`showAuthorBadge: false` hides the mark.

The mark says who owns the page and gives no rights. The owner can still be an
ordinary commenter, and a moderator need not own any page. For other badges, work them
out from your own data.

## The backend still decides

The interface shows controls to match the viewer. They are a convenience, not a check. Anyone can call your backend without the interface. A browser's
copy of the viewer can also be out of date: a time limit may have run out, or a
moderator's rights may have been removed since it was fetched. So your backend must
check every write for itself:

- The person is signed in, if signing in is required, and a guest's name is valid.
- They may comment, reply, edit or delete. Use the account from the verified sign-in,
  never a name or id sent by the browser.
- An edit or delete falls inside its time limit.
- The discussion is not locked.

The `locked` prop works the same way. It shuts the form and hides Reply, but the
adapter is not told about it. Your backend needs its own record of the lock. Editing
and deleting still follow the viewer.

The `@icouldbreathe/thread-spool/schema` entry exports `getCommentAffordances`. It is
the rule the interface uses to decide whether a comment may be edited, deleted or
replied to. Call it on your server to keep the two in step.

For the steps to choose who may post, add edit windows and make moderators, see
[Permissions and moderation](/guides/permissions-and-moderation/).
