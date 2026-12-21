---
title: Extending the Supabase example
description: What to add to the starter example, and where each change goes.
---

:::caution[Work in progress]
This page is a work in progress.

The SQL and TypeScript here are example code and have not been built or tested.
:::

The [Supabase example](https://github.com/icouldbreathe/thread-spool/blob/main/examples/supabase/README.md)
is a small, working comment section. The browser talks to the database directly, and
the database's rules decide what is allowed. It is example code to copy from, not a
package.

**What it gives you**

- Guests post comments and replies in plain text, under a name they type.
- Top-level comments come in numbered pages, newest or oldest first, with a total.
  Replies load when a comment is opened.
- One migration creates a table, a view that adds reply counts, and the access rules.
- `adapter.ts` is a complete [adapter](/guides/writing-an-adapter/) over them.

**What it leaves out**

- Sign-in. Everyone is a guest.
- Editing and deleting. The database has no rule that allows either, so the adapter
  refuses without sending a request.
- Moderators, Markdown and spam protection. Anyone with the project's public key can
  post in any discussion under any name. The owner removes comments in the Supabase
  dashboard, and removing a comment removes its replies.

This page adds them in the order most sites need them, and says where each change goes.
To run the example first, follow its README: create the table, set
`.env.local`, then run `pnpm dev:supabase`.

:::note
The SQL and TypeScript on this page are example code. They have not been built or
tested. They were only checked by reading them against the example's schema and
adapter and the library's contract. Treat them as a starting point, and run the
example's own checks after each change (see [Check your changes](#check-your-changes)).
Sections marked _Steps only_ list steps without finished code.
:::

## Where changes go

Most additions touch three places:

- **The database.** Put new SQL in a new migration, not in the first one. From
  `examples/supabase`, `pnpm dlx supabase@3.0.0 migration new accounts` creates an
  empty file in `supabase/migrations/`. Apply it as the README describes: `db push --remote`
  for a hosted project, or `db reset` on a local one.
- **`src/adapter.ts`.** It maps rows to comments and reports what the viewer may do.
- **`src/App.tsx`.** It holds the `session` and `config` for the provider.

The library never decides what a person may do. The adapter's `getViewer` reports it
so the interface shows the right buttons, and the database enforces it. Every rule
below therefore has two halves: a policy in SQL, and a matching value in `getViewer`.
See [Authors and permissions](/concepts/authors-and-permissions/) for the ideas and
[Writing an adapter](/guides/writing-an-adapter/) for the methods.

## Sign-in and identity providers

This section adds sign-in with GitHub through Supabase Auth. Comments already
posted stay valid as guest comments, and guests can still post unless you turn that off (see [Spam protection](#spam-protection)).

### Set up the provider

In the Supabase dashboard, enable the GitHub provider under Authentication. Give
GitHub the callback URL that the dashboard shows, and add your site's address to the
allowed redirect URLs. Supabase's
[GitHub guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-github) has the
steps, including the callback URL for a local project. The example's `supabase/config.toml`
sets no provider, so a local project needs that configuration added.

### The database

This migration adds three things: a public record of each account's name and picture,
a column that points a comment at its account, and an insert rule that stops anyone
posting as someone else.

```sql title="supabase/migrations/…_accounts.sql"
-- A public record of each account. Anyone can read it; nobody can change it
-- through the API.
create table public.thread_spool_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  avatar_url text check (avatar_url like 'https://%')
);
alter table public.thread_spool_profiles enable row level security;
create policy "Anyone can read profiles" on public.thread_spool_profiles
  for select to anon, authenticated using (true);
revoke all on public.thread_spool_profiles from anon, authenticated;
grant select on public.thread_spool_profiles to anon, authenticated;

-- Fill it when someone signs in for the first time.
create function public.thread_spool_create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}');
begin
  insert into public.thread_spool_profiles (id, display_name, avatar_url)
  values (
    new.id,
    left(coalesce(nullif(trim(meta ->> 'name'), ''), nullif(trim(meta ->> 'user_name'), ''), 'Someone'), 80),
    case when meta ->> 'avatar_url' like 'https://%' then meta ->> 'avatar_url' end
  );
  return new;
end $$;
create trigger thread_spool_create_profile after insert on auth.users
  for each row execute function public.thread_spool_create_profile();

-- A comment has either a guest name or an author, never both.
alter table public.thread_spool_comments
  add column author_id uuid references public.thread_spool_profiles (id),
  add column updated_at timestamptz,
  alter column guest_name drop not null,
  add constraint thread_spool_comments_one_author
    check ((author_id is null) = (guest_name is not null));

-- Guests post with no author. A signed-in person posts as themselves.
drop policy "Anyone can post comments" on public.thread_spool_comments;
create policy "Post as a guest or as yourself" on public.thread_spool_comments
  for insert to anon, authenticated
  with check (author_id is null or author_id = (select auth.uid()));
grant insert (author_id) on public.thread_spool_comments to anon, authenticated;

-- The feed gains the author's name and picture. A view's `c.*` is fixed when the
-- view is created, so it is dropped and made again, with its grants.
drop view public.thread_spool_feed;
create view public.thread_spool_feed with (security_invoker = true) as
select
  c.id, c.discussion_id, c.parent_id, c.guest_name, c.author_id, c.body,
  c.created_at, c.updated_at,
  p.display_name as author_name, p.avatar_url as author_avatar_url,
  (select count(*) from public.thread_spool_comments r where r.parent_id = c.id) as reply_count
from public.thread_spool_comments c
left join public.thread_spool_profiles p on p.id = c.author_id;
revoke all on public.thread_spool_feed from anon, authenticated;
grant select on public.thread_spool_feed to anon, authenticated;
```

Some notes on this migration:

- The insert rule is the important part. Without it, anyone could send another
  person's `author_id`. With it, the database accepts only `null` (a guest) or the
  caller's own id.
- The profile is copied from the provider's metadata once, when the account is
  created. The trigger reads `name`, `user_name` and `avatar_url`, which are the keys a
  GitHub account is expected to carry. Check what your own accounts hold under
  Authentication, Users, because this was not checked against a live GitHub sign-in.
  The profile does not change when the person later renames themselves at GitHub.
- `author_id` has no `on delete` action, so deleting an account that has comments is
  refused. Decide what you want in that case, such as turning its comments into
  guest comments, before you allow it.

### The adapter

Rows now carry an author, so `toComment` handles two cases and the row types gain the new
columns. A write does not go through the view, so it reads the profile through the
foreign key:

```ts title="src/adapter.ts"
export interface CommentRow {
  id: string;
  parent_id: string | null;
  guest_name: string | null;
  author_id: string | null;
  author_name: string | null;
  author_avatar_url: string | null;
  body: string;
  created_at: string;
  updated_at: string | null;
}

/** What an insert or update returns, with the profile read through `author_id`. */
type WrittenRow = Omit<CommentRow, "author_name" | "author_avatar_url"> & {
  author: { display_name: string; avatar_url: string | null } | null;
};
const WRITTEN_COLUMNS =
  "id, parent_id, guest_name, author_id, body, created_at, updated_at, " +
  "author:thread_spool_profiles(display_name, avatar_url)";

const toComment = (row: CommentRow): Comment => ({
  id: row.id,
  parentId: row.parent_id,
  author: row.author_id
    ? {
        kind: "authenticated",
        id: row.author_id,
        displayName: row.author_name ?? "Someone",
        ...(row.author_avatar_url ? { avatarUrl: row.author_avatar_url } : {}),
      }
    : { kind: "guest", displayName: row.guest_name ?? "Guest" },
  body: { source: { value: row.body, mimeType: "text/plain" } },
  timestamps: {
    createdAt: row.created_at,
    ...(row.updated_at ? { updatedAt: row.updated_at } : {}),
  },
});

const fromWritten = ({ author, ...row }: WrittenRow): Comment =>
  toComment({
    ...row,
    author_name: author?.display_name ?? null,
    author_avatar_url: author?.avatar_url ?? null,
  });
```

A signed-in author's `id` is the account's id, the same on every comment the account
wrote. The library compares it with the viewer's `id` to find the person's own
comments. Never use an email address here, since this data is public.

`FeedRow` extends `CommentRow` as before, so reads need no other change. In `create`,
pick the author from the Supabase session and read the profile back:

```ts title="src/adapter.ts"
async create({ discussionId, draft, signal }) {
  // Only the interface reads this. The database checks `author_id` itself.
  const { data } = await client.auth.getSession();
  const userId = data.session?.user.id;
  const guestName = draft.guestName?.trim();
  if (!userId && !guestName) throw new ThreadSpoolError("invalid-input");

  const { rows } = await run<WrittenRow>(
    client
      .from("thread_spool_comments")
      .insert({
        discussion_id: discussionId,
        parent_id: draft.parentId,
        body: draft.body.source.value,
        ...(userId ? { author_id: userId } : { guest_name: guestName }),
      })
      .select(WRITTEN_COLUMNS),
    signal,
  );
  const [row] = rows;
  if (!row) throw new ThreadSpoolError("unavailable");
  return { comment: fromWritten(row) };
},
```

`getViewer` now reports the account id. The permissions stay as they were:

```ts title="src/adapter.ts"
async getViewer() {
  // The session is the one the client has stored, so this only drives the interface.
  // The database still checks the token on every write.
  const { data } = await client.auth.getSession();
  return {
    id: data.session?.user.id ?? null,
    permissions: {
      canComment: true,
      canReply: true,
      canEditOwn: false,
      canEditAny: false,
      canDeleteOwn: false,
      canDeleteAny: false,
    },
  };
},
```

### The app

The library does no signing in. Supabase does, and the app tells the library what
happened through the `session` prop. Split the discussion into its own component so
that hooks can run after the client check:

```tsx title="src/App.tsx"
import {
  ThreadSpool,
  ThreadSpoolProvider,
  type ThreadSpoolAdapter,
} from "@icouldbreathe/thread-spool";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useMemo, useState } from "react";
// …the other imports stay as they are.

function Discussion({ client, adapter }: { client: SupabaseClient; adapter: ThreadSpoolAdapter }) {
  const [auth, setAuth] = useState<Session | null>(null);

  useEffect(() => {
    // Called once with the stored session, then on every sign-in and sign-out.
    const { data } = client.auth.onAuthStateChange((_event, next) => setAuth(next));
    return () => data.subscription.unsubscribe();
  }, [client]);

  const userId = auth?.user.id ?? null;
  const metadata: Record<string, unknown> = auth?.user.user_metadata ?? {};
  const name = typeof metadata.name === "string" ? metadata.name : "Signed in";
  const avatar = typeof metadata.avatar_url === "string" ? metadata.avatar_url : undefined;

  // Replace the object only when the person changes.
  const session = useMemo(
    () => ({
      sessionKey: userId,
      user: userId ? { displayName: name, ...(avatar ? { avatarUrl: avatar } : {}) } : null,
      onSignIn: async () => {
        await client.auth.signInWithOAuth({
          provider: "github",
          options: { redirectTo: window.location.href },
        });
      },
      onSignOut: async () => {
        await client.auth.signOut();
      },
    }),
    [client, userId, name, avatar],
  );

  return (
    <ThreadSpoolProvider
      adapter={adapter}
      session={session}
      config={{
        allowAnonymous: true,
        inputMimeType: "text/plain",
        maxDisplayNameLength: 80,
        maxCommentLength: 5000,
      }}
    >
      <ThreadSpool discussionId="supabase-demo" />
    </ThreadSpoolProvider>
  );
}
```

In `App`, render `<Discussion client={client} adapter={adapter} />` inside
`ExampleShell`. Change the check for a missing adapter to `!client || !adapter`, so
that `client` is not null when it is used.

Three things to note:

- `sessionKey` is the account id, or `null` when signed out. It changes on sign-in and
  sign-out, so the library asks `getViewer` again. It does not reload the comments.
- `session.user` only draws the "Commenting as" line and the sign-out button.
  Readers see the profile's name and picture on each comment, so a later GitHub
  rename can leave the two different.
- `signInWithOAuth` sends the browser to GitHub and back. Supabase's client picks up
  the session from the address when the page loads, and `onAuthStateChange` then
  reports it.

The adapter guide's [session](/guides/writing-an-adapter/#the-session) section explains
the props.

### Linked profiles

:::note[Steps only]
These are example steps with no finished code. Nothing here has been built or tested.
:::

A comment's author can also carry `profiles`, such as a GitHub handle that
links to the person's page. To add it:

1. Add a `github_handle` column to `thread_spool_profiles` and fill it in the trigger.
   Copy it only when `new.raw_app_meta_data ->> 'provider'` is `github`. That value is
   set by Supabase. The user-editable metadata is not proof of which provider created
   the account. Not checked: what GitHub puts in the metadata at the moment the row is
   inserted.
2. Add the column to the feed view, and to `WRITTEN_COLUMNS` through the embed.
3. Send `profiles: [{ provider: "github", handle, url: "https://github.com/" + handle }]`
   on the author in `toComment`.
4. Name the provider in `config`, so readers see a label and a logo and not the id:

```tsx
config={{
  identityProviders: { github: { label: "GitHub", iconUrl: "/icons/github.svg" } },
}}
```

A linked handle is public, and it shows on every comment the account ever wrote, old
ones included. The [configuration reference](/reference/configuration/) lists the
header options. [Authors and permissions](/concepts/authors-and-permissions/) says what
a reader can and cannot tell from a header.

## Editing and deleting

Both need accounts, so that a comment has an owner. This section lets an author edit
or delete their own comment for 15 minutes after posting.

### The database

```sql title="supabase/migrations/…_edit_and_delete.sql"
-- Only the body can be changed. The time of the edit is set here, not by the client.
create function public.thread_spool_touch() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;
create trigger thread_spool_touch before update on public.thread_spool_comments
  for each row execute function public.thread_spool_touch();

create policy "Authors edit their own comments for 15 minutes" on public.thread_spool_comments
  for update to authenticated
  using (author_id = (select auth.uid()) and created_at > now() - interval '15 minutes')
  with check (author_id = (select auth.uid()));
grant update (body) on public.thread_spool_comments to authenticated;

-- A comment with replies cannot be deleted by its author: deleting it would also
-- delete the replies of other people.
create policy "Authors delete their own comments for 15 minutes" on public.thread_spool_comments
  for delete to authenticated
  using (
    author_id = (select auth.uid())
    and created_at > now() - interval '15 minutes'
    and not exists (
      select 1 from public.thread_spool_comments r
      where r.parent_id = thread_spool_comments.id
    )
  );
grant delete on public.thread_spool_comments to authenticated;
```

Two details matter. The old column grants still apply, so a visitor cannot
set `updated_at`, `created_at` or `author_id` on an update: only `body` is granted.
And a delete removes the comment's replies too, because the foreign key cascades. That
is why the rule above refuses a comment with replies. To keep replies, see
[Placeholders for deleted comments](#placeholders-for-deleted-comments).

### The adapter

An update or delete that the database refuses does not fail. It affects no rows and
returns no error. Ask for the affected rows back and treat none as a refusal. Replace
the two methods that refused before:

```ts title="src/adapter.ts"
async update({ discussionId, commentId, draft, signal }) {
  const { rows } = await run<WrittenRow>(
    client
      .from("thread_spool_comments")
      .update({ body: draft.body.source.value })
      .eq("id", commentId)
      // The ids come from the browser. Check the comment is in this discussion.
      .eq("discussion_id", discussionId)
      .select(WRITTEN_COLUMNS),
    signal,
  );
  const [row] = rows;
  // A refusal and a missing comment look the same here.
  if (!row) throw new ThreadSpoolError("forbidden");
  return { comment: fromWritten(row) };
},

async delete({ discussionId, commentId, signal }) {
  const { rows } = await run<{ id: string }>(
    client
      .from("thread_spool_comments")
      .delete()
      .eq("id", commentId)
      .eq("discussion_id", discussionId)
      .select("id"),
    signal,
  );
  if (rows.length === 0) throw new ThreadSpoolError("forbidden");
},
```

Then report the permissions in `getViewer`, with the same 15 minutes as seconds:

```ts title="src/adapter.ts"
async getViewer() {
  const { data } = await client.auth.getSession();
  const id = data.session?.user.id ?? null;
  return {
    id,
    permissions: {
      canComment: true,
      canReply: true,
      canEditOwn: id !== null,
      canEditAny: false,
      canDeleteOwn: id !== null,
      canDeleteAny: false,
    },
    limits: { editOwnWithinSeconds: 900, deleteOwnWithinSeconds: 900 },
  };
},
```

The number 15 now lives in two places, the SQL and `limits`. The database wins if they
differ. The library hides each button when the limit passes, using the browser's
clock, so a reader with a wrong clock can see a button that the database then refuses.
That reader gets a `forbidden` error. See [Errors](/guides/writing-an-adapter/#errors).

A guest has no account, so a guest comment can never be edited or deleted by its
writer. Only a moderator can, below.

## Moderators

A moderator may delete any comment. This section lists them in a table that visitors
cannot read or write.

```sql title="supabase/migrations/…_moderators.sql"
create table public.thread_spool_moderators (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.thread_spool_moderators enable row level security;
revoke all on public.thread_spool_moderators from anon, authenticated;

-- Policies cannot read a table that visitors have no rights on, so a function that
-- runs with its owner's rights answers instead.
create function public.thread_spool_is_moderator() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.thread_spool_moderators where user_id = (select auth.uid())
  )
$$;
revoke execute on function public.thread_spool_is_moderator() from public;
grant execute on function public.thread_spool_is_moderator() to authenticated;

-- Replace the delete rule from the last section: moderators may delete any comment.
drop policy "Authors delete their own comments for 15 minutes" on public.thread_spool_comments;
create policy "Authors delete their own comments, moderators any" on public.thread_spool_comments
  for delete to authenticated
  using (
    (select public.thread_spool_is_moderator())
    or (
      author_id = (select auth.uid())
      and created_at > now() - interval '15 minutes'
      and not exists (
        select 1 from public.thread_spool_comments r
        where r.parent_id = thread_spool_comments.id
      )
    )
  );
```

Make someone a moderator in the dashboard's SQL editor, using their id from
Authentication, Users:

```sql
insert into public.thread_spool_moderators (user_id) values ('the-account-id');
```

A moderator's delete takes the replies with it, since the rule above does not check
for them. That suits spam. For anything else, consider
[placeholders](#placeholders-for-deleted-comments).

In `getViewer`, ask the database, and report `canDeleteAny`:

```ts title="src/adapter.ts"
async getViewer() {
  const { data } = await client.auth.getSession();
  const id = data.session?.user.id ?? null;

  let isModerator = false;
  if (id) {
    const { data: answer, error } = await client.rpc("thread_spool_is_moderator");
    if (error) throw normalizeThreadSpoolError(error);
    isModerator = answer === true;
  }

  return {
    id,
    permissions: {
      canComment: true,
      canReply: true,
      canEditOwn: id !== null,
      canEditAny: false,
      canDeleteOwn: id !== null,
      canDeleteAny: isModerator,
    },
    limits: { editOwnWithinSeconds: 900, deleteOwnWithinSeconds: 900 },
  };
},
```

The viewer is cached by `sessionKey`, five minutes by default. When you make someone a
moderator, they see the buttons when the cache runs out (`viewerCacheTimeMs`). Signing
in again with the same account does not force a refresh, because the key is the same.
The database enforces the change at once. If the request fails, the library keeps the
comment form and Reply, and hides Edit and Delete.

The marking could instead come from a claim in the sign-in token, set in the user's
`app_metadata`. That needs no table, but a change only reaches a person when their
token is refreshed. The table takes effect on the next request.

To limit a moderator to some discussions, add a `discussion_id` column to the table and
pass the comment's `discussion_id` to the function. `getViewer` receives a
`discussionId` for this reason. The steps for deciding who moderates are in
[Permissions and moderation](/guides/permissions-and-moderation/).

## Markdown

:::note[Steps only]
These are example steps with no finished code. Nothing here has been built or tested.
:::

The example stays plain text because Postgres has no Markdown renderer
built in, and HTML from the browser must not be trusted. Rendering has to happen on a
server you control, such as a Supabase Edge Function.

1. **Render and sanitise in an Edge Function.** It receives the draft with the
   person's token, renders the Markdown to HTML and strips anything unsafe. The
   sanitiser must also drop every `data-thread-*` attribute, because the library finds
   the lines of a thread by them. See [Markdown](/guides/markdown/).
2. **Store both.** Add a `body_html text` column. The function saves the source in
   `body` and the HTML in `body_html`. It does this for edits too, or the HTML goes
   stale.
3. **Close the direct route.** Today a visitor inserts straight into the table. Leave
   `body_html` out of every grant, and have the function write with the service-role
   key, which stays on the server and never reaches the browser. Without this, anyone
   could post their own HTML.
4. **Change the adapter.** `create` and `update` call the function, for example with
   `client.functions.invoke`, and map its answer. `toComment` sends the HTML as
   `body.rendered` and the source as Markdown:

   ```ts
   body: {
     source: { value: row.body, mimeType: "text/markdown" },
     ...(row.body_html
       ? { rendered: { value: row.body_html, mimeType: "text/html" } }
       : {}),
   },
   ```

   Comments posted earlier have no `body_html`, so they still show as plain text.

5. **Change the config.** Remove `inputMimeType: "text/plain"`. The default is
   `"text/markdown"`. Add `formHelp` to list the syntax your renderer supports.

The library puts `body.rendered` on the page as it is, so the sanitising step matters
most.

## Spam protection

The example has none. This section gives two steps that need no server of your own,
then lists what does need one.

### Require sign-in

The simplest protection is to stop guests. In `App.tsx`, set `allowAnonymous: false`.
The form then reads "Sign in to post" and shows a sign-in button, because the session
passes `onSignIn`. The interface is only a convenience, so close the database too:

```sql
drop policy "Post as a guest or as yourself" on public.thread_spool_comments;
create policy "Post as yourself" on public.thread_spool_comments
  for insert to authenticated
  with check (author_id = (select auth.uid()));
```

See [Who can post](/reference/configuration/#who-can-post).

### Limit how fast people post

A trigger can count a person's recent comments. This one allows five a minute per
account. It cannot limit guests, since they have nothing to count by.

```sql
create function public.thread_spool_limit_rate() returns trigger language plpgsql as $$
begin
  if (
    select count(*) from public.thread_spool_comments
    where author_id = new.author_id and created_at > now() - interval '1 minute'
  ) >= 5 then
    raise sqlstate 'PT429' using message = 'Too many comments';
  end if;
  return new;
end $$;
create trigger thread_spool_limit_rate before insert on public.thread_spool_comments
  for each row when (new.author_id is not null)
  execute function public.thread_spool_limit_rate();
```

PostgREST, the API in front of the database, is documented to read a `PT` code with three
digits as the HTTP status to return. Supabase's own error list does not mention this, and
it was not checked on a project. Without it, the error is a plain 400, which the adapter
maps to `invalid-input`. If it works, `run` already passes the status to
`normalizeThreadSpoolError`, which maps 429 to `rate-limited`, so the form can word the
problem.

### Guests and everything else

:::note[Steps only]
These are example steps with no finished code. Nothing here has been built or tested.
:::

- **Captcha.** Supabase Auth can require a captcha when someone signs in or signs up.
  That protects accounts, not guest comments.
- **Guest limits.** A guest has no identity in the database. Limits by address, word
  filters or a captcha on each comment need an Edge Function in front of the insert,
  and the table's insert grant removed from visitors, as in the Markdown steps.
- **Holding comments for approval.** The library cannot do this today. It shows a saved
  comment to its writer as if readers could see it. A held comment would look
  published to its author, and would not be.

## Placeholders for deleted comments

:::note[Steps only]
These are example steps with no finished code. Nothing here has been built or tested.
:::

Deleting a comment deletes its replies, and the rules above refuse an
author's delete when there are replies. To keep the replies instead, turn deletion
into a flag and send a placeholder, called a tombstone:

1. Add a `deleted_at timestamptz` column. A delete becomes an update that sets it, so
   write the update policy for it, and drop the delete policy for authors.
2. **Hide the content in the database.** A row-level rule hides rows, not columns. A
   deleted comment's `body` stays readable through the table, so revoke visitors' read
   rights on the table and read through the view. In the view, return `null` for
   `body` and the author when `deleted_at` is set. This makes the rules
   harder to read, so do it only when people delete often.
3. **Return a tombstone from the adapter.** For a deleted comment that still has
   replies, return this node and leave the rest out:

   ```ts
   {
     kind: "tombstone",
     view: { tombstone: { id: row.id, parentId: row.parent_id }, directReplyCount: row.reply_count },
     replies: null,
   }
   ```

   A deleted comment with no replies is not returned. Filter it out in
   `getRoots` and `getReplies`, and count only what you return, so `totalRootCount` and
   the pages stay right.

4. **Know what it shows.** A tombstone has no Reply, Edit or Delete, and shows no body,
   author or time. Its replies stay readable, and readers can reply to them.

[Writing an adapter](/guides/writing-an-adapter/) describes the node shapes.

## Check your changes

The example's `test/database.sql` checks the original rules as a visitor, and it
asserts that no policy allows an update or delete. After the changes above, that
assertion fails by design. Change it, and add checks for each new rule. Check that a
person cannot set another `author_id`, cannot edit after 15 minutes and cannot delete a
comment with replies, and that only a moderator can delete someone else's comment. Run
it as the README describes. Also update the README, which still says nobody can edit or delete.

From the repository root, `pnpm check:example` builds the library and runs the lint,
types and a build for the example. It does not contact Supabase.
