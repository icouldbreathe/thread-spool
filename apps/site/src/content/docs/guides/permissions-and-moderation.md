---
title: Permissions and moderation
description: Decide who may post, edit and delete, and let moderators step in.
---

:::note
This page is a short summary while the full guide is written. The
[comment model reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/comment-model.md#viewer-permissions-and-affordances)
has the details.
:::

Your backend decides what each person may do. The adapter's `getViewer` reports it
for one discussion: may they comment, reply, edit or delete their own comments, and
edit or delete anyone's, with optional time limits on their own. The interface offers
only what is allowed, and your backend must still refuse anything else, since it
can be called without the interface. See [The viewer](/guides/writing-an-adapter/#the-viewer).

- **Guests:** `allowAnonymous` lets people who are not signed in post under a name
  they type. Your backend still decides whether to accept it. See
  [Who can post](/guides/configuration/#who-can-post).
- **Edit windows:** `limits.editOwnWithinSeconds` and `deleteOwnWithinSeconds` close
  editing or deleting a while after posting.
- **Moderators:** report `canEditAny` or `canDeleteAny` for them. The discussion
  id is passed to `getViewer`, so someone can moderate one discussion and not another.
  See [Moderators](/guides/extending-the-supabase-example/#moderators) in the Supabase
  guide.
- **Locked discussions:** the `locked` prop shuts the form and hides Reply.

Your server can apply the interface's own rules with `getCommentAffordances` from the
`@icouldbreathe/thread-spool/schema` entry.
