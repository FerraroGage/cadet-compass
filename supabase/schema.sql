-- Cadet Compass: database for accounts. Run this once in the Supabase SQL editor (free tier).
-- It can be run again safely.
--
-- Rules this file enforces:
--   1. A cadet can read and write only their own rows (row-level security on every table).
--   2. XP cannot be set by the app. Only award_xp() changes it, and it works the points out itself.
--   3. Deleting the account deletes every row that belongs to it.
-- Stored per cadet: display name, avatar number, branch, region (a state, never a precise location),
-- level, XP events and card progress. Email and password are held by Supabase Auth, not in these tables.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null default 'Cadet',
  avatar smallint not null default 0 check (avatar between 0 and 7),
  branch text check (branch in ('usmc', 'army', 'navy', 'usaf', 'ussf', 'uscg')),
  region text check (char_length(region) <= 40),
  level text check (char_length(level) <= 20),
  terms_version text check (char_length(terms_version) <= 20),
  xp integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.progress (
  user_id uuid not null references auth.users on delete cascade,
  fact_id text not null check (char_length(fact_id) <= 120),
  card jsonb not null check (pg_column_size(card) < 400),
  updated_at timestamptz not null default now(),
  primary key (user_id, fact_id)
);

create table if not exists public.xp_events (
  id uuid primary key,
  user_id uuid not null references auth.users on delete cascade,
  kind text not null,
  day date not null,
  pts integer not null,
  score numeric,
  n integer,
  created_at timestamptz not null default now()
);
create index if not exists xp_events_user_kind_day on public.xp_events (user_id, kind, day);

-- ---- Row-level security ------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.progress enable row level security;
alter table public.xp_events enable row level security;

revoke all on public.profiles, public.progress, public.xp_events from anon, authenticated;

-- Profile: read your own; change only the columns listed. xp, id and created_at are not on the list.
grant select on public.profiles to authenticated;
grant update (display_name, avatar, branch, region, level, terms_version) on public.profiles to authenticated;
drop policy if exists "own profile: read" on public.profiles;
create policy "own profile: read" on public.profiles for select to authenticated using (auth.uid() = id);
drop policy if exists "own profile: update" on public.profiles;
create policy "own profile: update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

-- Card progress: all your own.
grant select, insert, update, delete on public.progress to authenticated;
drop policy if exists "own progress" on public.progress;
create policy "own progress" on public.progress for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- XP events: read your own. There is no insert, update or delete policy: only award_xp() writes here.
grant select on public.xp_events to authenticated;
drop policy if exists "own xp events: read" on public.xp_events;
create policy "own xp events: read" on public.xp_events for select to authenticated using (auth.uid() = user_id);

-- ---- A profile row for every new account -------------------------------------

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---- Display names -----------------------------------------------------------
-- The same check as src/lib/names.ts. Keep the two word lists the same.

-- What is wrong with a name, or null if it is fine. Display names and class names both use it.
create or replace function public.name_problem(t text, hi integer) returns text
language plpgsql immutable set search_path = '' as $$
declare
  plain text := translate(lower(trim(t)), '013457@$!8', 'oieastasib');
  squeezed text := regexp_replace(regexp_replace(plain, '[^a-z]', '', 'g'), '(.)\1+', '\1', 'g');
begin
  if t is null or char_length(trim(t)) not between 2 and hi or trim(t) !~ '^[[:alnum:] ._-]+$' then
    return format('Use 2 to %s letters, numbers, spaces, dots, dashes or underscores.', hi);
  end if;
  -- squeezed has repeated letters collapsed, so the words are written that way here.
  if squeezed ~ '(fuck|shit|bitch|cunt|niger|niga|fagot|retard|whore|slut|ashole|pusy|penis|vagina|porn|nazi|hitler|bastard|jiz|dildo|molest|suicide)'
     or plain ~ '(^|[^a-z])(kkk|ass|dick|cock|rape|pedo|wank|sex|fag|cum|tit|tits|hoe|admin|moderator|mod|staff|official|instructor|support)($|[^a-z])' then
    return 'Pick a different name. That one is not allowed.';
  end if;
  return null;
end $$;
revoke all on function public.name_problem(text, integer) from public, anon, authenticated;

-- security definer so the trigger can call name_problem, which no app role may call directly.
create or replace function public.clean_name() returns trigger
language plpgsql security definer set search_path = '' as $$
declare problem text := public.name_problem(new.display_name, 20);
begin
  if problem is not null then raise exception '%', problem; end if;
  new.display_name := trim(new.display_name);
  return new;
end $$;
drop trigger if exists profiles_clean_name on public.profiles;
create trigger profiles_clean_name before insert or update of display_name on public.profiles for each row execute function public.clean_name();
-- Trigger functions run only as triggers; no app role needs to call them.
revoke all on function public.clean_name(), public.handle_new_user() from public, anon, authenticated;

-- ---- XP ----------------------------------------------------------------------
-- The app sends what happened (a kind, a day, a quiz score). It never sends points.
-- Mirrors src/lib/xp.ts: the same values and the same caps.
-- shortcut: a quiz score is still the app's word, since the questions are marked on the device.
-- The caps bound what a tampered app can claim: about 345 XP a day. Move marking to the server if XP ever buys anything.

create or replace function public.award_xp(p_id uuid, p_kind text, p_day date, p_score numeric default null, p_n integer default null) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  pts integer := 0;
  cap integer;
  s numeric := least(1, greatest(0, coalesce(p_score, 0)));
  found_pts integer;
  found_user uuid;
begin
  if uid is null then raise exception 'Sign in first.'; end if;

  -- The same event sent twice (a retry after a dropped connection) pays once.
  select e.pts, e.user_id into found_pts, found_user from public.xp_events e where e.id = p_id;
  if found then return case when found_user = uid then found_pts else 0 end; end if;

  -- One writer at a time per cadet, so two requests cannot both slip under a cap.
  perform 1 from public.profiles p where p.id = uid for update;

  pts := case p_kind
    when 'lesson' then 10
    when 'review' then 5
    when 'placement' then 50
    when 'goal' then 20
    when 'streak' then case p_n when 7 then 50 when 30 then 150 when 100 then 500 else 0 end
    when 'quiz' then case when s < 0.7 then 0 else 10 + round(s * 10)::integer + case when s = 1 then 10 else 0 end end
    else null end;
  if pts is null then raise exception 'Unknown activity.'; end if;

  -- No future days, and nothing older than 60 days (guest progress merged at sign-up can be that old).
  if p_day > current_date + 1 or p_day < current_date - 60 then pts := 0; end if;
  -- Days more than a week back pay only in the sign-up merge: the first hour of a new account, and at most
  -- 3,000 XP in all. A week covers a cadet who studied offline; without this a tampered app could fill all
  -- 60 days at the daily caps (about 20,000 XP) on a fresh account in one go.
  if pts > 0 and p_day < current_date - 7 then
    if (select p.created_at from public.profiles p where p.id = uid) < now() - interval '1 hour'
       or (select coalesce(sum(e.pts), 0) from public.xp_events e where e.user_id = uid and e.day < current_date - 7) + pts > 3000 then
      pts := 0;
    end if;
  end if;

  if p_kind = 'placement' then
    if exists (select 1 from public.xp_events e where e.user_id = uid and e.kind = 'placement' and e.pts > 0) then pts := 0; end if;
  elsif p_kind = 'streak' then
    if exists (select 1 from public.xp_events e where e.user_id = uid and e.kind = 'streak' and e.n = p_n and e.pts > 0)
       -- The streak must be real: XP earned on each of the n days ending on p_day.
       or (select count(distinct e.day) from public.xp_events e where e.user_id = uid and e.pts > 0 and e.kind <> 'streak' and e.day between p_day - (p_n - 1) and p_day) < p_n then
      pts := 0;
    end if;
  else
    cap := case p_kind when 'goal' then 1 else 5 end;
    if (select count(*) from public.xp_events e where e.user_id = uid and e.kind = p_kind and e.day = p_day and e.pts > 0) >= cap then pts := 0; end if;
  end if;

  insert into public.xp_events (id, user_id, kind, day, pts, score, n) values (p_id, uid, p_kind, p_day, pts, case when p_kind = 'quiz' then s end, p_n);
  update public.profiles set xp = xp + pts where id = uid;
  return pts;
end $$;
revoke all on function public.award_xp(uuid, text, date, numeric, integer) from public, anon;
grant execute on function public.award_xp(uuid, text, date, numeric, integer) to authenticated;

-- ---- Account deletion --------------------------------------------------------
-- Removes the sign-in record; the profile, progress and XP rows go with it (on delete cascade).

create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;

-- ==== Classes and leaderboards =================================================
-- Rules this section enforces:
--   1. No app role can read or write the class tables directly: they have row-level security on and no
--      policies, and every privilege is revoked. All reads and changes go through the functions below,
--      and each one checks who is asking before it does anything.
--   2. Members see only a class's name, its members' display names and avatars, and weekly XP.
--      Never an email, an account id or a region. Members are handled by a random member id.
--   3. Join and link codes are made here, from 10 characters of a 31-symbol alphabet (about 50 bits).
--      Wrong codes are limited to 10 an hour per account, so codes cannot be guessed by script.
--   4. Limits: 60 members a class, 5 classes joined, 3 classes owned, 5 classes created a day,
--      5 linked classes. A link code works once and only for a day.
--   5. Linked classes see each other's name, member count and weekly XP totals, never anyone's name.
-- Weekly XP is the sum of points the server awarded (award_xp) since Monday, so it cannot be typed in.

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 30),
  owner uuid not null references auth.users on delete cascade,
  join_code text not null unique check (join_code ~ '^[A-Z0-9]{10}$'),
  link_code text unique check (link_code ~ '^[A-Z0-9]{10}$'),
  link_expires timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists classes_owner on public.classes (owner);

create table if not exists public.class_members (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  unique (class_id, user_id)
);
create index if not exists class_members_user on public.class_members (user_id);

create table if not exists public.class_links (
  a uuid not null references public.classes on delete cascade,
  b uuid not null references public.classes on delete cascade,
  created_at timestamptz not null default now(),
  primary key (a, b),
  check (a < b)
);
create index if not exists class_links_b on public.class_links (b);

-- Wrong codes and new classes, counted per account for the limits above. Rows older than a day are cleared.
create table if not exists public.class_attempts (
  user_id uuid not null references auth.users on delete cascade,
  kind text not null check (kind in ('code', 'create')),
  at timestamptz not null default now()
);
create index if not exists class_attempts_user on public.class_attempts (user_id, kind, at);

alter table public.classes enable row level security;
alter table public.class_members enable row level security;
alter table public.class_links enable row level security;
alter table public.class_attempts enable row level security;
revoke all on public.classes, public.class_members, public.class_links, public.class_attempts from public, anon, authenticated;

-- ---- Helpers (no app role may call these) -----------------------------------

-- A random code. gen_random_uuid() is cryptographically random; bytes of 248 and up are skipped so every symbol is equally likely.
-- Version 4 UUIDs fix the high bits of bytes 6 and 8, so only the other 14 bytes are used.
create or replace function public.new_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text := '';
  bytes bytea;
  b integer;
begin
  while char_length(code) < 10 loop
    bytes := uuid_send(gen_random_uuid());
    for i in 0..15 loop
      continue when i in (6, 8);
      b := get_byte(bytes, i);
      if b < 248 and char_length(code) < 10 then code := code || substr(alphabet, b % 31 + 1, 1); end if;
    end loop;
  end loop;
  return code;
end $$;

-- A typed code, cleaned: capitals, no spaces or dashes. Anything else is not a code.
create or replace function public.tidy_code(p text) returns text
language sql immutable set search_path = '' as $$
  select case when c ~ '^[A-Z0-9]{10}$' then c end from (select upper(regexp_replace(coalesce(p, ''), '[[:space:]-]', '', 'g')) as c) x
$$;

-- True when this account has used up its wrong-code tries for the hour. Also clears old rows.
create or replace function public.too_many_tries(uid uuid) returns boolean
language plpgsql set search_path = '' as $$
begin
  delete from public.class_attempts where user_id = uid and at < now() - interval '1 day';
  return (select count(*) from public.class_attempts where user_id = uid and kind = 'code' and at > now() - interval '1 hour') >= 10;
end $$;

create or replace function public.is_member(uid uuid, cid uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.class_members m where m.user_id = uid and m.class_id = cid)
$$;

create or replace function public.is_owner(uid uuid, cid uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (select 1 from public.classes c where c.id = cid and c.owner = uid)
$$;

-- Points the server awarded this week (Monday on), per account.
create or replace function public.week_points(uid uuid) returns integer
language sql stable set search_path = '' as $$
  select coalesce(sum(e.pts), 0)::integer from public.xp_events e where e.user_id = uid and e.day >= date_trunc('week', current_date)::date
$$;

-- A fresh code that no class uses yet.
create or replace function public.unused_code() returns text
language plpgsql volatile set search_path = '' as $$
declare code text;
begin
  loop
    code := public.new_code();
    exit when not exists (select 1 from public.classes c where c.join_code = code or c.link_code = code);
  end loop;
  return code;
end $$;

revoke all on function public.new_code(), public.tidy_code(text), public.too_many_tries(uuid), public.is_member(uuid, uuid),
  public.is_owner(uuid, uuid), public.week_points(uuid), public.unused_code() from public, anon, authenticated;

-- ---- What the app may call ---------------------------------------------------
-- Problems come back as a message instead of an error where a failed try has to be counted:
-- an error would undo the row that counts it.

create or replace function public.create_class(p_name text) returns table (class_id uuid, join_code text, problem text)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  bad text := public.name_problem(p_name, 30);
  cid uuid;
  code text;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  perform 1 from public.profiles p where p.id = uid for update; -- one change at a time per account, so the limits hold
  if bad is not null then return query select null::uuid, null::text, bad; return; end if;
  if (select count(*) from public.classes c where c.owner = uid) >= 3 then
    return query select null::uuid, null::text, 'You can run up to 3 classes. Delete one first.'; return;
  end if;
  if (select count(*) from public.class_members m where m.user_id = uid) >= 5 then
    return query select null::uuid, null::text, 'You are in 5 classes, the most allowed. Leave one first.'; return;
  end if;
  if (select count(*) from public.class_attempts a where a.user_id = uid and a.kind = 'create' and a.at > now() - interval '1 day') >= 5 then
    return query select null::uuid, null::text, 'You have made 5 classes today. Try again tomorrow.'; return;
  end if;
  code := public.unused_code();
  insert into public.classes (name, owner, join_code) values (trim(p_name), uid, code) returning id into cid;
  insert into public.class_members (class_id, user_id) values (cid, uid);
  insert into public.class_attempts (user_id, kind) values (uid, 'create');
  return query select cid, code, null::text;
end $$;

create or replace function public.join_class(p_code text) returns table (class_id uuid, problem text)
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  code text := public.tidy_code(p_code);
  cid uuid;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  perform 1 from public.profiles p where p.id = uid for update;
  if public.too_many_tries(uid) then
    return query select null::uuid, 'Too many wrong codes. Wait an hour and try again.'; return;
  end if;
  select c.id into cid from public.classes c where c.join_code = code;
  if cid is null then
    insert into public.class_attempts (user_id, kind) values (uid, 'code');
    return query select null::uuid, 'No class has that code. Check it with whoever runs the class.'; return;
  end if;
  if public.is_member(uid, cid) then return query select cid, null::text; return; end if;
  if (select count(*) from public.class_members m where m.user_id = uid) >= 5 then
    return query select null::uuid, 'You are in 5 classes, the most allowed. Leave one first.'; return;
  end if;
  perform 1 from public.classes c where c.id = cid for update; -- so two cadets cannot both take the last seat
  if (select count(*) from public.class_members m where m.class_id = cid) >= 60 then
    return query select null::uuid, 'That class is full.'; return;
  end if;
  insert into public.class_members (class_id, user_id) values (cid, uid);
  return query select cid, null::text;
end $$;

-- The caller's classes. The join code is shown only to the class's owner.
create or replace function public.my_classes() returns table (class_id uuid, name text, owner boolean, members integer, join_code text)
language plpgsql security definer stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  return query
    select c.id, c.name, c.owner = uid, (select count(*)::integer from public.class_members x where x.class_id = c.id),
           case when c.owner = uid then c.join_code end
    from public.classes c join public.class_members m on m.class_id = c.id and m.user_id = uid
    order by m.joined_at;
end $$;

-- A class's members, most XP this week first. Only members can see it.
create or replace function public.class_board(p_class uuid) returns table (member uuid, name text, avatar smallint, points integer, me boolean, owner boolean)
language plpgsql security definer stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if not public.is_member(uid, p_class) then raise exception 'Not a member of that class.'; end if;
  return query
    select m.id, p.display_name, p.avatar, public.week_points(m.user_id), m.user_id = uid, c.owner = m.user_id
    from public.class_members m join public.profiles p on p.id = m.user_id join public.classes c on c.id = m.class_id
    where m.class_id = p_class
    order by 4 desc, 2;
end $$;

-- Leaving a class you run deletes it, with everyone's membership; the app warns first.
create or replace function public.leave_class(p_class uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if public.is_owner(uid, p_class) then delete from public.classes where id = p_class;
  else delete from public.class_members where class_id = p_class and user_id = uid;
  end if;
end $$;

create or replace function public.remove_member(p_member uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  delete from public.class_members m using public.classes c
   where m.id = p_member and c.id = m.class_id and c.owner = uid and m.user_id <> uid;
  if not found then raise exception 'Only the person who runs the class can remove members.'; end if;
end $$;

-- A new join code, for when the old one got out. Members already in stay in.
create or replace function public.reset_code(p_class uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); code text;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if not public.is_owner(uid, p_class) then raise exception 'Only the person who runs the class can do that.'; end if;
  code := public.unused_code();
  update public.classes set join_code = code where id = p_class;
  return code;
end $$;

-- A one-time code another class's owner can use, within a day, to link the two classes.
create or replace function public.make_link_code(p_class uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); code text;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if not public.is_owner(uid, p_class) then raise exception 'Only the person who runs the class can do that.'; end if;
  code := public.unused_code();
  update public.classes set link_code = code, link_expires = now() + interval '1 day' where id = p_class;
  return code;
end $$;

create or replace function public.link_class(p_class uuid, p_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  code text := public.tidy_code(p_code);
  other uuid;
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if not public.is_owner(uid, p_class) then raise exception 'Only the person who runs the class can do that.'; end if;
  perform 1 from public.profiles p where p.id = uid for update;
  if public.too_many_tries(uid) then return 'Too many wrong codes. Wait an hour and try again.'; end if;
  select c.id into other from public.classes c where c.link_code = code and c.link_expires > now() and c.id <> p_class;
  if other is null then
    insert into public.class_attempts (user_id, kind) values (uid, 'code');
    return 'That link code is wrong or has expired. Ask for a new one.';
  end if;
  if exists (select 1 from public.class_links l where l.a = least(p_class, other) and l.b = greatest(p_class, other)) then
    return null;
  end if;
  if (select count(*) from public.class_links l where p_class in (l.a, l.b)) >= 5
     or (select count(*) from public.class_links l where other in (l.a, l.b)) >= 5 then
    return 'A class can be linked to 5 others at most.';
  end if;
  insert into public.class_links (a, b) values (least(p_class, other), greatest(p_class, other));
  update public.classes set link_code = null, link_expires = null where id = other; -- one use only
  return null;
end $$;

create or replace function public.unlink_class(p_class uuid, p_other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if not public.is_owner(uid, p_class) then raise exception 'Only the person who runs the class can do that.'; end if;
  delete from public.class_links where a = least(p_class, p_other) and b = greatest(p_class, p_other);
end $$;

-- This class and the classes linked to it: totals only, never a person.
create or replace function public.linked_board(p_class uuid) returns table (class_id uuid, name text, members integer, points integer, mine boolean)
language plpgsql security definer stable set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'Sign in first.'; end if;
  if not public.is_member(uid, p_class) then raise exception 'Not a member of that class.'; end if;
  return query
    select c.id, c.name, (select count(*)::integer from public.class_members m where m.class_id = c.id),
           (select coalesce(sum(public.week_points(m.user_id)), 0)::integer from public.class_members m where m.class_id = c.id),
           c.id = p_class
    from public.classes c
    where c.id = p_class
       or c.id in (select l.b from public.class_links l where l.a = p_class union select l.a from public.class_links l where l.b = p_class)
    order by 4 desc;
end $$;

revoke all on function public.create_class(text), public.join_class(text), public.my_classes(), public.class_board(uuid),
  public.leave_class(uuid), public.remove_member(uuid), public.reset_code(uuid), public.make_link_code(uuid),
  public.link_class(uuid, text), public.unlink_class(uuid, uuid), public.linked_board(uuid) from public, anon;
grant execute on function public.create_class(text), public.join_class(text), public.my_classes(), public.class_board(uuid),
  public.leave_class(uuid), public.remove_member(uuid), public.reset_code(uuid), public.make_link_code(uuid),
  public.link_class(uuid, text), public.unlink_class(uuid, uuid), public.linked_board(uuid) to authenticated;
