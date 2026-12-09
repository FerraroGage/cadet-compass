-- Cadet Compass: instructors for classes. Run after schema.sql, in the Supabase SQL editor.
-- It can be run again safely. To undo it, run instructors-rollback.sql.
--
-- Rules this file enforces:
--   1. The cadet who runs a class adds an instructor with a one-time code that works for a day.
--      The app cannot check that someone is really an instructor, so the class owner vouches for them.
--   2. Instructors are not members: they are not on the leaderboard and earn nothing from the class.
--   3. An instructor sees, for each member: weekly XP, days studied, cards learned and due, cards learned
--      and missed per module, the module with the most misses, the 10 cards missed most, and quiz averages
--      for this week and last. Never an email, an account id, a region, a level or a typed answer.
--   4. Every member can see the instructors' display names. Only the instructor can remove themselves:
--      cadets, the class owner included, cannot. Deleting the class removes its instructors.
--   5. No app role can read or write class_instructors directly. Everything goes through the functions below.
--   6. Limits: 3 instructors a class, 10 classes per instructor. Wrong codes count toward the same
--      10-an-hour limit as join and link codes.

create table if not exists public.class_instructors (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  added_at timestamptz not null default now(),
  unique (class_id, user_id)
);
create index if not exists class_instructors_user on public.class_instructors (user_id);

alter table public.classes add column if not exists instructor_code text unique check (instructor_code ~ '^[A-Z0-9]{10}$');
alter table public.classes add column if not exists instructor_expires timestamptz;

alter table public.class_instructors enable row level security;
revoke all on public.class_instructors from public, anon, authenticated;

-- ---- Helpers (no app role may call these) -----------------------------------

create or replace function public.is_instructor(uid uuid, cid uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.class_instructors i where i.user_id = uid and i.class_id = cid)
$$;

-- Card progress is written by the cadet's own app, so the report reads it defensively:
-- a value that is not a number or a date counts as nothing instead of breaking the whole report.
create or replace function public.safe_int(t text) returns integer
language plpgsql immutable set search_path = '' as $$
begin
  return case when t ~ '^[0-9]{1,6}$' then t::integer end;
end $$;

create or replace function public.safe_date(t text) returns date
language plpgsql immutable set search_path = '' as $$
begin
  return case when t ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then t::date end;
exception when others then
  return null;
end $$;

revoke all on function public.is_instructor(uuid, uuid), public.safe_int(text), public.safe_date(text) from public, anon, authenticated;

-- ---- What the app may call ---------------------------------------------------

-- A one-time instructor code, good for a day. A new one replaces the old one.
create or replace function public.make_instructor_code(p_class uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); code text;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if not public.is_owner(uid, p_class) then raise exception 'Only the person who runs the class can do that.'; end if;
  loop
    code := public.unused_code();
    exit when not exists (select 1 from public.classes c where c.instructor_code = code);
  end loop;
  update public.classes set instructor_code = code, instructor_expires = now() + interval '1 day' where id = p_class;
  return code;
end $$;

-- Problems come back as a message, so a wrong code is still counted (an error would undo the count).
create or replace function public.become_instructor(p_code text) returns table (class_id uuid, problem text)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  code text := public.tidy_code(p_code);
  cid uuid;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  perform 1 from public.profiles p where p.id = uid for update; -- one change at a time per account, so the limits hold
  if public.too_many_tries(uid) then
    return query select null::uuid, 'Too many wrong codes. Wait an hour and try again.'; return;
  end if;
  select c.id into cid from public.classes c where c.instructor_code = code and c.instructor_expires > now();
  if cid is null then
    insert into public.class_attempts (user_id, kind) values (uid, 'code');
    return query select null::uuid, 'That instructor code is wrong or has expired. Ask the class for a new one.'; return;
  end if;
  if public.is_instructor(uid, cid) then return query select cid, null::text; return; end if;
  if public.is_member(uid, cid) then
    return query select null::uuid, 'You are a member of this class. A member cannot also be its instructor.'; return;
  end if;
  if (select count(*) from public.class_instructors i where i.user_id = uid) >= 10 then
    return query select null::uuid, 'You are an instructor for 10 classes, the most allowed.'; return;
  end if;
  perform 1 from public.classes c where c.id = cid for update; -- so two people cannot both take the last place
  if (select count(*) from public.class_instructors i where i.class_id = cid) >= 3 then
    return query select null::uuid, 'That class already has 3 instructors.'; return;
  end if;
  insert into public.class_instructors (class_id, user_id) values (cid, uid);
  update public.classes set instructor_code = null, instructor_expires = null where id = cid; -- one use only
  return query select cid, null::text;
end $$;

-- The classes the caller is an instructor for.
create or replace function public.instructor_classes() returns table (class_id uuid, name text, members integer)
language plpgsql security definer stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  return query
    select c.id, c.name, (select count(*)::integer from public.class_members m where m.class_id = c.id)
    from public.classes c join public.class_instructors i on i.class_id = c.id and i.user_id = uid
    order by i.added_at;
end $$;

-- One row per member. Instructors of the class only. The return type changed, so drop the old one first.
drop function if exists public.class_report(uuid);
create or replace function public.class_report(p_class uuid)
returns table (member uuid, name text, avatar smallint, points integer, days_active integer, last_day date,
               learned integer, due integer, modules jsonb, weakest text, missed jsonb,
               quiz_week numeric, quizzes_week integer, quiz_last_week numeric)
language plpgsql security definer stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if not public.is_instructor(uid, p_class) then raise exception 'Only an instructor of that class can see its report.'; end if;
  return query
    with cards as (
      select g.user_id, g.fact_id, split_part(g.fact_id, '.', 2) as module,
             coalesce(public.safe_int(g.card->>'reps'), 0) as reps,
             coalesce(public.safe_int(g.card->>'lapses'), 0) as lapses,
             public.safe_date(g.card->>'due') as due
      from public.progress g
      join public.class_members m on m.user_id = g.user_id and m.class_id = p_class
      where split_part(g.fact_id, '.', 2) in ('ranks', 'ribbons', 'chain', 'uniform', 'drill', 'knowledge', 'regulations')
    ),
    per_module as (
      select c.user_id, c.module, count(*) filter (where c.reps > 0)::integer as learned, sum(c.lapses)::integer as misses
      from cards c group by c.user_id, c.module
    ),
    quizzes as (
      select e.user_id, e.day, e.score from public.xp_events e
      join public.class_members m on m.user_id = e.user_id and m.class_id = p_class
      where e.kind = 'quiz' and e.score between 0 and 1 and e.day > current_date - 14
    )
    select m.id, p.display_name, p.avatar, public.week_points(m.user_id),
           (select count(distinct e.day)::integer from public.xp_events e where e.user_id = m.user_id and e.day > current_date - 7),
           (select max(e.day) from public.xp_events e where e.user_id = m.user_id),
           (select count(*)::integer from cards c where c.user_id = m.user_id and c.reps > 0),
           (select count(*)::integer from cards c where c.user_id = m.user_id and c.due <= current_date),
           coalesce((select jsonb_object_agg(pm.module, jsonb_build_object('learned', pm.learned, 'misses', pm.misses)) from per_module pm where pm.user_id = m.user_id), '{}'::jsonb),
           (select pm.module from per_module pm where pm.user_id = m.user_id and pm.misses > 0 order by pm.misses desc, pm.module limit 1),
           coalesce((select jsonb_agg(jsonb_build_object('id', t.fact_id, 'misses', t.lapses) order by t.lapses desc, t.fact_id)
                     from (select c.fact_id, c.lapses from cards c where c.user_id = m.user_id and c.lapses > 0
                           order by c.lapses desc, c.fact_id limit 10) t), '[]'::jsonb),
           (select round(avg(q.score), 2) from quizzes q where q.user_id = m.user_id and q.day > current_date - 7),
           (select count(*)::integer from quizzes q where q.user_id = m.user_id and q.day > current_date - 7),
           (select round(avg(q.score), 2) from quizzes q where q.user_id = m.user_id and q.day <= current_date - 7)
    from public.class_members m join public.profiles p on p.id = m.user_id
    where m.class_id = p_class
    order by 2;
end $$;

-- The class's instructors, by display name. Members and instructors of the class can see it.
create or replace function public.list_instructors(p_class uuid) returns table (instructor uuid, name text, me boolean)
language plpgsql security definer stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if not (public.is_member(uid, p_class) or public.is_instructor(uid, p_class)) then raise exception 'Not part of that class.'; end if;
  return query
    select i.id, p.display_name, i.user_id = uid
    from public.class_instructors i join public.profiles p on p.id = i.user_id
    where i.class_id = p_class
    order by i.added_at;
end $$;

-- An instructor leaves. Cadets cannot remove an instructor, not even the class owner.
create or replace function public.remove_instructor(p_class uuid, p_instructor uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  delete from public.class_instructors i
   where i.id = p_instructor and i.class_id = p_class and i.user_id = uid;
  if not found then raise exception 'Only the instructor can do that.'; end if;
end $$;

revoke all on function public.make_instructor_code(uuid), public.become_instructor(text), public.instructor_classes(),
  public.class_report(uuid), public.list_instructors(uuid), public.remove_instructor(uuid, uuid) from public, anon;
grant execute on function public.make_instructor_code(uuid), public.become_instructor(text), public.instructor_classes(),
  public.class_report(uuid), public.list_instructors(uuid), public.remove_instructor(uuid, uuid) to authenticated;
