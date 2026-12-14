-- Thread Spool backend for a Supabase project. The app reads and writes this table
-- itself, so the rules below are what keeps that safe. Visitors are guests who type
-- a name; nobody can change or delete a comment through the API.

create table public.thread_spool_comments (
  id uuid primary key default gen_random_uuid(),
  discussion_id text not null check (char_length(discussion_id) between 1 and 500),
  parent_id uuid,
  guest_name text not null check (char_length(guest_name) <= 80 and guest_name ~ '\S'),
  body text not null check (char_length(body) <= 5000 and body ~ '\S'),
  created_at timestamptz not null default now(),
  unique (id, discussion_id),
  -- A reply stays in its parent's discussion, and goes when the parent does.
  foreign key (parent_id, discussion_id)
    references public.thread_spool_comments (id, discussion_id) on delete cascade
);

-- Top-level comments of a discussion, in either order.
create index on public.thread_spool_comments (discussion_id, created_at, id)
  where parent_id is null;
-- Replies of a comment, in reading order; also serves the foreign key and reply counts.
create index on public.thread_spool_comments (parent_id, discussion_id, created_at, id);

-- A comment with its reply count, so one request can show it.
create view public.thread_spool_feed with (security_invoker = true) as
select c.*, (select count(*) from public.thread_spool_comments r where r.parent_id = c.id) as reply_count
from public.thread_spool_comments c;

alter table public.thread_spool_comments enable row level security;

create policy "Anyone can read comments" on public.thread_spool_comments
  for select to anon, authenticated using (true);
create policy "Anyone can post comments" on public.thread_spool_comments
  for insert to anon, authenticated with check (true);
-- There is no update or delete policy, so neither is possible through the API.

-- Start from nothing, then grant only what the app needs. A visitor cannot set `id`
-- or `created_at`.
revoke all on public.thread_spool_comments, public.thread_spool_feed from anon, authenticated;
grant select on public.thread_spool_comments, public.thread_spool_feed to anon, authenticated;
grant insert (discussion_id, parent_id, guest_name, body)
  on public.thread_spool_comments to anon, authenticated;
