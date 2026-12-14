-- Checks what a visitor may and may not do. Everything is rolled back.
-- Run it as the database owner; it switches to the visitor roles itself. It only
-- looks at its own discussions, A and B, so other comments in the database are fine.
begin;

-- Two discussions, a comment with a reply in one, and a comment in the other.
insert into public.thread_spool_comments (id, discussion_id, parent_id, guest_name, body) values
  ('00000000-0000-4000-8000-00000000000a', 'A', null, 'Ada', 'Root'),
  ('00000000-0000-4000-8000-00000000000b', 'A', '00000000-0000-4000-8000-00000000000a', 'Bo', 'Reply'),
  ('00000000-0000-4000-8000-00000000000c', 'B', null, 'Cy', 'Other');

do $$
declare visitor text; new_id uuid;
begin
  foreach visitor in array array['anon', 'authenticated'] loop
    execute format('set local role %I', visitor);

    -- Reads, with the reply count.
    assert (select count(*) from public.thread_spool_comments where discussion_id in ('A', 'B')) = 3,
      visitor || ' reads comments';
    assert (select reply_count from public.thread_spool_feed where id = '00000000-0000-4000-8000-00000000000a') = 1,
      visitor || ' reads the feed with reply counts';

    -- Posting a root and a reply works and returns the row.
    insert into public.thread_spool_comments (discussion_id, parent_id, guest_name, body)
      values ('A', null, 'Dee', 'New root') returning id into new_id;
    assert new_id is not null, visitor || ' gets the saved row back';
    insert into public.thread_spool_comments (discussion_id, parent_id, guest_name, body)
      values ('A', '00000000-0000-4000-8000-00000000000a', 'Dee', 'New reply');
    assert (select count(*) from public.thread_spool_comments where discussion_id = 'A' and guest_name = 'Dee') = 2,
      visitor || ' posts';
    -- The defaults fill in the id and the time.
    assert (select bool_and(id is not null and created_at <= now()) from public.thread_spool_comments
      where discussion_id in ('A', 'B')),
      visitor || ' gets an id and a time';

    reset role;
    delete from public.thread_spool_comments where discussion_id = 'A' and guest_name = 'Dee';
  end loop;
end $$;

-- Each statement below must be refused with the named error (SQLSTATE). The function
-- lives in `public` so the visitor roles can call it; the rollback removes it.
create function public.thread_spool_test_refused(statement text, expect text) returns void
language plpgsql as $$
begin
  execute statement;
  raise exception 'was allowed: %', statement;
exception when others then
  if sqlstate <> expect then
    raise exception 'wrong error % (wanted %) for: % -- %', sqlstate, expect, statement, sqlerrm;
  end if;
end $$;

do $$
declare
  visitor text;
  insufficient constant text := '42501';
  check_failed constant text := '23514';
  fk_failed constant text := '23503';
  insert_ text := 'insert into public.thread_spool_comments (discussion_id, parent_id, guest_name, body) values ';
begin
  foreach visitor in array array['anon', 'authenticated'] loop
    execute format('set local role %I', visitor);

    -- Only four columns may be set.
    perform public.thread_spool_test_refused(
      'insert into public.thread_spool_comments (id, discussion_id, guest_name, body) values (gen_random_uuid(), ''A'', ''Eve'', ''x'')',
      insufficient);
    perform public.thread_spool_test_refused(
      'insert into public.thread_spool_comments (discussion_id, guest_name, body, created_at) values (''A'', ''Eve'', ''x'', ''2000-01-01'')',
      insufficient);

    -- Nothing is changed or removed.
    perform public.thread_spool_test_refused('update public.thread_spool_comments set body = ''changed''', insufficient);
    perform public.thread_spool_test_refused('delete from public.thread_spool_comments', insufficient);
    perform public.thread_spool_test_refused('truncate public.thread_spool_comments', insufficient);
    perform public.thread_spool_test_refused('insert into public.thread_spool_feed (id) values (gen_random_uuid())', insufficient);

    -- A reply stays in its parent's discussion, and its parent must exist.
    perform public.thread_spool_test_refused(insert_ || '(''B'', ''00000000-0000-4000-8000-00000000000a'', ''Eve'', ''x'')', fk_failed);
    perform public.thread_spool_test_refused(insert_ || '(''A'', gen_random_uuid(), ''Eve'', ''x'')', fk_failed);

    -- Blank and too-long values.
    perform public.thread_spool_test_refused(insert_ || '(''A'', null, '' '', ''x'')', check_failed);
    perform public.thread_spool_test_refused(insert_ || '(''A'', null, ''Eve'', E'' \n\t'')', check_failed);
    perform public.thread_spool_test_refused(insert_ || '(''A'', null, ''Eve'', '''')', check_failed);
    perform public.thread_spool_test_refused(insert_ || format('(''A'', null, %L, ''x'')', repeat('n', 81)), check_failed);
    perform public.thread_spool_test_refused(insert_ || format('(''A'', null, ''Eve'', %L)', repeat('b', 5001)), check_failed);
    perform public.thread_spool_test_refused(insert_ || '('''', null, ''Eve'', ''x'')', check_failed);
    perform public.thread_spool_test_refused(insert_ || format('(%L, null, ''Eve'', ''x'')', repeat('d', 501)), check_failed);
    perform public.thread_spool_test_refused(insert_ || '(null, null, ''Eve'', ''x'')', '23502');

    -- The limits themselves are allowed.
    insert into public.thread_spool_comments (discussion_id, parent_id, guest_name, body)
      values (repeat('d', 500), null, repeat('n', 80), repeat('b', 5000));

    reset role;
    delete from public.thread_spool_comments where discussion_id = repeat('d', 500);
  end loop;
end $$;

-- Facts read from the catalogue.
do $$
begin
  assert (select relrowsecurity from pg_class where oid = 'public.thread_spool_comments'::regclass),
    'row level security is on';
  assert (select count(*) from pg_policies where tablename = 'thread_spool_comments' and cmd in ('UPDATE', 'DELETE', 'ALL')) = 0,
    'no policy allows an update or delete';
  assert (select reloptions @> array['security_invoker=true'] from pg_class where oid = 'public.thread_spool_feed'::regclass),
    'the feed runs with the reader''s rights';
end $$;

rollback;
