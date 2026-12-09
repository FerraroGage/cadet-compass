-- Undoes instructors.sql. Classes, members, links and XP are left as they are.
-- It can be run again safely, and on a database where instructors.sql was never run.

drop function if exists public.make_instructor_code(uuid);
drop function if exists public.become_instructor(text);
drop function if exists public.instructor_classes();
drop function if exists public.class_report(uuid);
drop function if exists public.list_instructors(uuid);
drop function if exists public.remove_instructor(uuid, uuid);
drop function if exists public.is_instructor(uuid, uuid);
drop function if exists public.safe_int(text);
drop function if exists public.safe_date(text);

drop table if exists public.class_instructors;

alter table public.classes drop column if exists instructor_code;
alter table public.classes drop column if exists instructor_expires;
