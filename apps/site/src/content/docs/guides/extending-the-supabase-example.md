---
title: Extending the Supabase example
description: What to add to the starter example, and where each change goes.
---

The [Supabase example](https://github.com/icouldbreathe/thread-spool/blob/main/examples/supabase/README.md) is a starting point: guests
post plain text, and nothing else is built in. This page lists what to add, roughly in
the order most sites need it, and where each change goes. Code and worked examples
come later; for now these are outlines, not tested steps.

Most additions touch three places: the migration in `examples/supabase/supabase/`,
`adapter.ts`, and the `session` and `config` in `App.tsx`. The library never decides
what a person may do. The adapter's `getViewer` reports it and the database enforces it.

## Sign-in and identity providers

Add Supabase Auth and let people sign in with a provider such as GitHub. Adding
accounts is a compatible change: add a nullable `author_id` column that points to the
account, and keep `guest_name` for guests. Comments already posted stay valid as guests.

- **Database:** the column, an insert rule that pins `author_id` to the signed-in
  user, and a public record of each account's name and picture.
- **Adapter:** authors with an `id` for signed-in people, and a viewer with that `id`.
- **App:** a sign-in control, a session with a `user` and a `sessionKey` that changes
  with each sign-in, and `identityProviders` for the profiles you show.

The [integration reference](https://github.com/icouldbreathe/thread-spool/blob/main/docs/development/reference/integration.md) describes the
session and the author model.

## Editing and deleting

Needs accounts, so that a comment has an owner. Add update and delete rules for the
owner, often with a time limit, and report that limit in the viewer's `limits`. Replace
the adapter's refusals with real requests, which return the saved comment.

## Moderators

Mark moderators in a place users cannot change, such as a role claim in the token, add
rules that let them delete any comment, and report `canDeleteAny` in the viewer.

## Markdown

Render and sanitize it on a server, such as a Supabase Edge Function, and send the
result as `body.rendered`. Never trust HTML from the browser. This is why the example
stays plain text.

## Spam protection

The example has none. Options include a captcha, rate limits, holding new comments for
approval and word filters. They need a server or Edge Function in front of the insert,
and the table's insert grant removed from visitors.

## Placeholders for deleted comments

Deleting a comment deletes its replies. To keep replies, turn deletion into a flag, so
that the feed returns only the comment's `id` and `parentId` as a tombstone. This makes the
access rules harder to read, and is worth it once people delete often.
