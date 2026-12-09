// Runs supabase/schema.sql in a real Postgres (PGlite) set up like Supabase, then tries to get around it
// the way a script with the public anon key could. Every test here is an attack that must fail, or a rule that must hold.
import { beforeAll, describe, expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

let db: PGlite;
const ids: string[] = [];
const user = (i: number) => ids[i];

/** Runs one statement as a role, signed in as a user (or not), the way PostgREST does for each request. */
async function as<T = Record<string, unknown>>(who: number | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec(`reset role`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [who === null ? '' : user(who)]);
  await db.exec(`set role ${who === null ? 'anon' : 'authenticated'}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec(`reset role`);
  }
}
const fails = (who: number | null, sql: string, params: unknown[] = []) => expect(as(who, sql, params)).rejects.toThrow();

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon nologin; create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    grant usage on schema public to anon, authenticated;
    -- Supabase grants everything in public to the app roles by default. The schema has to take it back.
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `);
  await db.exec(readFileSync('supabase/schema.sql', 'utf8'));
  await db.exec(readFileSync('supabase/schema.sql', 'utf8')); // it says it can be run again safely
  await db.exec(readFileSync('supabase/instructors.sql', 'utf8'));
  await db.exec(readFileSync('supabase/instructors.sql', 'utf8')); // also safe to run again
  for (let i = 0; i < 90; i++) {
    const id = (await db.query<{ id: string }>(`select gen_random_uuid() as id`)).rows[0].id;
    ids.push(id);
    await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `cadet${i}@example.com`]);
    await db.query(`update public.profiles set display_name = $2 where id = $1`, [id, `Cadet ${i}`]);
  }
}, 60_000); // loading Postgres and 90 accounts can pass the 10 s default when other test files run alongside

const TABLES = ['classes', 'class_members', 'class_links', 'class_attempts'];

describe('no direct access to class tables', () => {
  test.each(TABLES)('%s cannot be read or changed by anyone, signed in or not', async (t) => {
    for (const who of [null, 0]) {
      await fails(who, `select * from public.${t}`);
      await fails(who, `delete from public.${t}`);
      await fails(who, `update public.${t} set created_at = now()`.replace('created_at', t === 'class_attempts' ? 'at' : t === 'class_members' ? 'joined_at' : 'created_at'));
    }
    await fails(0, `insert into public.classes (name, owner, join_code) values ('Mine', $1, 'AAAAAAAAAA')`, [user(0)]);
    await fails(0, `insert into public.class_members (class_id, user_id) select id, $1 from public.classes`, [user(0)]);
  });

  test('helpers cannot be called by the app', async () => {
    for (const f of [`public.new_code()`, `public.unused_code()`, `public.name_problem('x', 20)`, `public.week_points('${'0'.repeat(8)}-0000-0000-0000-${'0'.repeat(12)}')`, `public.tidy_code('x')`]) await fails(0, `select ${f}`);
  });

  test('signed-out callers cannot use any class function', async () => {
    await fails(null, `select * from public.create_class('Alpha')`);
    await fails(null, `select * from public.join_class('AAAAAAAAAA')`);
    await fails(null, `select * from public.my_classes()`);
  });
});

describe('classes', () => {
  let cid = '', code = '';

  test('making a class gives a 10 character code, and a bad name is refused', async () => {
    const [r] = await as<{ class_id: string; join_code: string; problem: string | null }>(1, `select * from public.create_class('Kellogg Alpha')`);
    expect(r.problem).toBeNull();
    expect(r.join_code).toMatch(/^[A-HJKMNP-Z2-9]{10}$/);
    cid = r.class_id; code = r.join_code;
    const [bad] = await as<{ problem: string }>(1, `select * from public.create_class('sh1t class')`);
    expect(bad.problem).toMatch(/not allowed/);
    const [long] = await as<{ problem: string }>(1, `select * from public.create_class($1)`, ['x'.repeat(31)]);
    expect(long.problem).toMatch(/2 to 30/);
  });

  test('joining works with spaces, dashes and lower case, and only the owner sees the code', async () => {
    const typed = `${code.slice(0, 5).toLowerCase()}-${code.slice(5)} `;
    const [r] = await as<{ class_id: string; problem: string | null }>(2, `select * from public.join_class($1)`, [typed]);
    expect(r).toEqual({ class_id: cid, problem: null });
    const mine = await as<{ join_code: string | null; owner: boolean }>(2, `select * from public.my_classes()`);
    expect(mine).toHaveLength(1);
    expect(mine[0].join_code).toBeNull();
    expect((await as<{ join_code: string }>(1, `select * from public.my_classes()`))[0].join_code).toBe(code);
  });

  test('the leaderboard shows only name, avatar and weekly XP, to members only', async () => {
    await fails(3, `select * from public.class_board($1)`, [cid]);
    const today = (await db.query<{ d: string }>(`select current_date::text as d`)).rows[0].d;
    await as(2, `select public.award_xp(gen_random_uuid(), 'lesson', $1::date)`, [today]);
    const board = await as<Record<string, unknown>>(1, `select * from public.class_board($1)`, [cid]);
    expect(Object.keys(board[0]).sort()).toEqual(['avatar', 'me', 'member', 'name', 'owner', 'points']);
    expect(board[0]).toMatchObject({ name: 'Cadet 2', points: 10, me: false });
    expect(board.map((r) => r.member)).not.toContain(user(2)); // member ids are not account ids
  });

  test('wrong codes are limited to 10 an hour, then even the right code is refused', async () => {
    for (let i = 0; i < 10; i++) {
      const [r] = await as<{ problem: string }>(4, `select * from public.join_class('ZZZZZZZZZZ')`);
      expect(r.problem).toMatch(/No class/);
    }
    const [r] = await as<{ problem: string }>(4, `select * from public.join_class($1)`, [code]);
    expect(r.problem).toMatch(/Too many/);
  });

  test('only the owner can remove members or reset the code', async () => {
    const board = await as<{ member: string; me: boolean }>(2, `select * from public.class_board($1)`, [cid]);
    const ownerRow = board.find((r) => !r.me)!;
    await fails(2, `select public.remove_member($1)`, [ownerRow.member]);
    await fails(2, `select public.reset_code($1)`, [cid]);
    const fresh = (await as<{ reset_code: string }>(1, `select public.reset_code($1)`, [cid]))[0].reset_code;
    expect(fresh).not.toBe(code);
    expect((await as<{ problem: string }>(5, `select * from public.join_class($1)`, [code]))[0].problem).toMatch(/No class/);
    code = fresh;
    const me2 = board.find((r) => r.me)!;
    await as(1, `select public.remove_member($1)`, [me2.member]);
    expect(await as(2, `select * from public.my_classes()`)).toHaveLength(0);
  });

  test('limits: 3 classes owned, 5 joined, 60 members', async () => {
    await as(6, `select * from public.create_class('One')`);
    await as(6, `select * from public.create_class('Two')`);
    await as(6, `select * from public.create_class('Three')`);
    expect((await as<{ problem: string }>(6, `select * from public.create_class('Four')`))[0].problem).toMatch(/up to 3/);

    const codes: string[] = [];
    for (const n of [7, 8, 9, 10, 11, 12]) codes.push((await as<{ join_code: string }>(n, `select * from public.create_class('Class ${n}')`))[0].join_code);
    for (const c of codes.slice(0, 4)) expect((await as<{ problem: string | null }>(13, `select * from public.join_class($1)`, [c]))[0].problem).toBeNull();
    await as(13, `select * from public.create_class('Own')`);
    expect((await as<{ problem: string }>(13, `select * from public.join_class($1)`, [codes[4]]))[0].problem).toMatch(/5 classes/);

    // Class 12 has its owner; 59 more fill it to 60, and the next cadet is turned away.
    for (let n = 22; n < 22 + 59; n++) expect((await as<{ problem: string | null }>(n, `select * from public.join_class($1)`, [codes[5]]))[0].problem).toBeNull();
    expect((await as<{ members: number }>(12, `select * from public.my_classes()`))[0].members).toBe(60);
    expect((await as<{ problem: string }>(85, `select * from public.join_class($1)`, [codes[5]]))[0].problem).toMatch(/full/);
  });

  test('linked classes see totals only, and a link code works once', async () => {
    const other = (await as<{ class_id: string }>(20, `select * from public.create_class('Rival')`))[0];
    await fails(2, `select public.make_link_code($1)`, [other.class_id]);
    const link = (await as<{ make_link_code: string }>(20, `select public.make_link_code($1)`, [other.class_id]))[0].make_link_code;
    expect(await as<{ link_class: string | null }>(1, `select public.link_class($1, $2)`, [cid, link])).toEqual([{ link_class: null }]);
    const board = await as<Record<string, unknown>>(1, `select * from public.linked_board($1)`, [cid]);
    expect(board).toHaveLength(2);
    expect(Object.keys(board[0]).sort()).toEqual(['class_id', 'members', 'mine', 'name', 'points']);
    const again = (await as<{ class_id: string }>(21, `select * from public.create_class('Third')`))[0];
    expect((await as<{ link_class: string }>(21, `select public.link_class($1, $2)`, [again.class_id, link]))[0].link_class).toMatch(/wrong or has expired/);
    await fails(3, `select * from public.linked_board($1)`, [cid]);
  });

  test('display names are still checked, and deleting an account removes its memberships', async () => {
    await fails(5, `update public.profiles set display_name = 'admin' where id = auth.uid()`);
    await fails(5, `update public.profiles set xp = 99999 where id = auth.uid()`);
    const before = (await as<{ members: number }>(1, `select * from public.my_classes()`))[0].members;
    await as(5, `select * from public.join_class($1)`, [code]);
    await as(5, `select public.delete_account()`);
    expect((await as<{ members: number }>(1, `select * from public.my_classes()`))[0].members).toBe(before);
  });
});

describe('XP backdating', () => {
  const day = async (back: number) => (await db.query<{ d: string }>(`select (current_date - $1::int)::text as d`, [back])).rows[0].d;
  const award = async (who: number, back: number) =>
    (await as<{ award_xp: number }>(who, `select public.award_xp(gen_random_uuid(), 'lesson', $1::date)`, [await day(back)]))[0].award_xp;

  test('a new account can merge older guest progress from days over a week back', async () => {
    let total = 0;
    for (let back = 8; back <= 60; back++) for (let i = 0; i < 5; i++) total += await award(85, back);
    expect(total).toBe(2650); // 53 days x 5 lessons x 10 XP, under the limit
    expect(await award(85, 8)).toBe(0); // that day is already at its cap
  });

  test('the merge stops at 3,000 XP from older days', async () => {
    const quiz = async (back: number) =>
      (await as<{ award_xp: number }>(87, `select public.award_xp(gen_random_uuid(), 'quiz', $1::date, 1)`, [await day(back)]))[0].award_xp;
    let total = 0;
    for (let back = 8; back <= 60; back++) for (let i = 0; i < 5; i++) total += await quiz(back); // 30 XP each, 7,950 at the daily caps
    expect(total).toBe(3000);
    expect(await quiz(0)).toBe(30); // today still pays
  });

  test('after the first hour, only the last week can be backdated', async () => {
    await db.exec(`reset role`);
    await db.query(`update public.profiles set created_at = now() - interval '2 hours' where id = $1`, [user(88)]);
    expect(await award(88, 8)).toBe(0);
    expect(await award(88, 30)).toBe(0);
    expect(await award(88, 7)).toBe(10); // studied offline this week
    expect(await award(88, 0)).toBe(10);
  });
});

describe('instructors', () => {
  // Accounts the tests above leave alone: 14 owns the class, 15 and 16 are members, the rest come in as needed.
  let cid = '', join = '', code = '';
  const today = async () => (await db.query<{ d: string }>(`select current_date::text as d`)).rows[0].d;
  const newCode = async (owner: number, cls: string) => (await as<{ c: string }>(owner, `select public.make_instructor_code($1) as c`, [cls]))[0].c;
  const become = async (who: number, c: string) => (await as<{ class_id: string | null; problem: string | null }>(who, `select * from public.become_instructor($1)`, [c]))[0];
  const report = (who: number) => as<Record<string, unknown>>(who, `select * from public.class_report($1)`, [cid]);

  test('setup: a class with two members', async () => {
    const r = (await as<{ class_id: string; join_code: string }>(14, `select * from public.create_class('Instructed')`))[0];
    cid = r.class_id; join = r.join_code;
    for (const n of [15, 16]) expect((await as<{ problem: string | null }>(n, `select * from public.join_class($1)`, [join]))[0].problem).toBeNull();
  });

  test('class_instructors cannot be read or changed directly, and the helpers cannot be called', async () => {
    for (const who of [null, 14, 15]) {
      await fails(who, `select * from public.class_instructors`);
      await fails(who, `delete from public.class_instructors`);
      await fails(who, `update public.class_instructors set added_at = now()`);
    }
    await fails(15, `insert into public.class_instructors (class_id, user_id) values ($1, $2)`, [cid, user(15)]);
    await fails(15, `update public.classes set instructor_code = 'AAAAAAAAAA'`);
    for (const f of [`public.is_instructor($1, $1)`, `public.safe_int('1')`, `public.safe_date('2026-01-01')`]) await fails(15, `select ${f}`, f.includes('$1') ? [user(15)] : []);
    for (const f of [`public.make_instructor_code($1)`, `public.class_report($1)`, `public.list_instructors($1)`]) await fails(null, `select * from ${f}`, [cid]);
    await fails(null, `select * from public.become_instructor('AAAAAAAAAA')`);
    await fails(null, `select * from public.instructor_classes()`);
  });

  test('only the owner makes a code, and it works once, for a non-member', async () => {
    await fails(15, `select public.make_instructor_code($1)`, [cid]);
    code = await newCode(14, cid);
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{10}$/);
    expect((await become(15, code)).problem).toMatch(/member/);
    expect((await become(14, code)).problem).toMatch(/member/); // the owner is a member too
    expect(await become(17, code.toLowerCase())).toEqual({ class_id: cid, problem: null });
    expect((await become(18, code)).problem).toMatch(/wrong or has expired/);
  });

  test('a code stops working after a day', async () => {
    const c = await newCode(14, cid);
    await db.exec(`reset role`);
    await db.query(`update public.classes set instructor_expires = now() - interval '1 minute' where id = $1`, [cid]);
    expect((await become(18, c)).problem).toMatch(/wrong or has expired/);
  });

  test('wrong instructor codes count toward the hourly limit', async () => {
    for (let i = 0; i < 10; i++) expect((await become(16, 'ZZZZZZZZZZ')).problem).toMatch(/wrong or has expired/);
    expect((await become(16, await newCode(14, cid))).problem).toMatch(/Too many/);
  });

  test('the report: study totals only, to instructors only, and bad progress rows do not break it', async () => {
    await as(15, `insert into public.progress (user_id, fact_id, card) values
      (auth.uid(), 'usmc.drill.a', '{"ef":2.5,"interval":1,"reps":1,"lapses":2,"due":"2000-01-01"}'),
      (auth.uid(), 'usmc.ranks.b', '{"ef":2.5,"interval":0,"reps":0,"lapses":1,"due":"2999-01-01"}'),
      (auth.uid(), 'usmc.chain.c', '{"reps":"lots","lapses":[],"due":"2026-99-99"}'),
      (auth.uid(), 'evil.hack.z', '{"reps":5}')`);
    await as(15, `select public.award_xp(gen_random_uuid(), 'lesson', $1::date)`, [await today()]);
    for (const [s, ago] of [[0.8, 0], [0.6, 1], [0.5, 9]] as const)
      await as(15, `select public.award_xp(gen_random_uuid(), 'quiz', $1::date - $2::integer, $3)`, [await today(), ago, s]);
    for (const who of [14, 15, 18]) await fails(who, `select * from public.class_report($1)`, [cid]);
    const rows = await report(17);
    expect(rows.map((r) => r.name)).toEqual(['Cadet 14', 'Cadet 15', 'Cadet 16']);
    expect(Object.keys(rows[0]).sort()).toEqual(['avatar', 'days_active', 'due', 'last_day', 'learned', 'member', 'missed', 'modules', 'name', 'points', 'quiz_last_week', 'quiz_week', 'quizzes_week', 'weakest']);
    expect(rows[1]).toMatchObject({
      days_active: 2, learned: 1, due: 1, weakest: 'drill', quizzes_week: 2,
      modules: { drill: { learned: 1, misses: 2 }, ranks: { learned: 0, misses: 1 }, chain: { learned: 0, misses: 0 } },
      missed: [{ id: 'usmc.drill.a', misses: 2 }, { id: 'usmc.ranks.b', misses: 1 }],
    });
    expect(Number(rows[1].quiz_week)).toBe(0.7);
    expect(Number(rows[1].quiz_last_week)).toBe(0.5);
    expect(rows[1].last_day).toBeTruthy();
    expect(rows[2]).toMatchObject({ points: 0, days_active: 0, learned: 0, due: 0, modules: {}, weakest: null, last_day: null, missed: [], quiz_week: null, quizzes_week: 0, quiz_last_week: null });
    expect(rows.map((r) => r.member)).not.toContain(user(15)); // member ids, not account ids
  });

  test('an instructor is not a member: not on the board, not in my_classes', async () => {
    const board = await as<{ name: string }>(14, `select * from public.class_board($1)`, [cid]);
    expect(board.map((r) => r.name)).not.toContain('Cadet 17');
    expect(await as(17, `select * from public.my_classes()`)).toHaveLength(0);
    await fails(17, `select * from public.class_board($1)`, [cid]);
    expect(await as(17, `select * from public.instructor_classes()`)).toEqual([{ class_id: cid, name: 'Instructed', members: 3 }]);
  });

  test('members and instructors see who the instructors are; outsiders do not', async () => {
    const list = await as<{ name: string; me: boolean }>(15, `select * from public.list_instructors($1)`, [cid]);
    expect(list.map((r) => [r.name, r.me])).toEqual([['Cadet 17', false]]);
    expect((await as<{ me: boolean }>(17, `select * from public.list_instructors($1)`, [cid]))[0].me).toBe(true);
    await fails(18, `select * from public.list_instructors($1)`, [cid]);
  });

  test('3 instructors a class at most', async () => {
    for (const n of [18, 19]) expect((await become(n, await newCode(14, cid))).problem).toBeNull();
    expect((await become(81, await newCode(14, cid))).problem).toMatch(/already has 3/);
  });

  test('no cadet can remove an instructor, not even the owner; an instructor can leave', async () => {
    const list = async () => as<{ instructor: string; name: string }>(14, `select * from public.list_instructors($1)`, [cid]);
    const id = (name: string) => list().then((l) => l.find((r) => r.name === name)!.instructor);
    await fails(15, `select public.remove_instructor($1, $2)`, [cid, await id('Cadet 18')]);
    await fails(14, `select public.remove_instructor($1, $2)`, [cid, await id('Cadet 18')]);
    await fails(17, `select public.remove_instructor($1, $2)`, [cid, await id('Cadet 18')]); // nor another instructor
    await as(18, `select public.remove_instructor($1, $2)`, [cid, await id('Cadet 18')]);
    await as(19, `select public.remove_instructor($1, $2)`, [cid, await id('Cadet 19')]);
    expect((await list()).map((r) => r.name)).toEqual(['Cadet 17']);
  });

  test('a removed member leaves the report', async () => {
    const board = await as<{ member: string; name: string }>(14, `select * from public.class_board($1)`, [cid]);
    await as(14, `select public.remove_member($1)`, [board.find((r) => r.name === 'Cadet 16')!.member]);
    expect((await report(17)).map((r) => r.name)).toEqual(['Cadet 14', 'Cadet 15']);
  });

  test('10 classes per instructor at most', async () => {
    const classes = [cid];
    for (const owner of [84, 86, 89]) for (let i = 0; i < 3; i++) classes.push((await as<{ class_id: string }>(owner, `select * from public.create_class('Unit ${owner}${i}')`))[0].class_id);
    const owners = [14, 84, 84, 84, 86, 86, 86, 89, 89, 89];
    for (let i = 0; i < 10; i++) expect((await become(83, await newCode(owners[i], classes[i]))).problem).toBeNull();
    expect((await become(17, await newCode(84, classes[1]))).problem).toBeNull(); // 17 is still free to take more
    const extra = (await as<{ class_id: string }>(82, `select * from public.create_class('Eleventh')`))[0].class_id;
    expect((await become(83, await newCode(82, extra))).problem).toMatch(/10 classes/);
  });

  test("deleting an instructor's account removes them from every class", async () => {
    await as(17, `select public.delete_account()`);
    expect((await as<{ name: string }>(15, `select * from public.list_instructors($1)`, [cid])).map((r) => r.name)).toEqual(['Cadet 83']);
  });
});

describe('instructor rollback', () => {
  test('undoes instructors.sql, runs twice, and leaves classes working', async () => {
    await db.exec(`reset role`);
    await db.exec(readFileSync('supabase/instructors-rollback.sql', 'utf8'));
    await db.exec(readFileSync('supabase/instructors-rollback.sql', 'utf8'));
    const left = await db.query(`select 1 from pg_proc where proname in ('class_report', 'become_instructor', 'is_instructor') union all
      select 1 from information_schema.columns where table_name = 'classes' and column_name like 'instructor%' union all
      select 1 from information_schema.tables where table_name = 'class_instructors'`);
    expect(left.rows).toHaveLength(0);
    expect((await as<{ name: string }>(14, `select * from public.my_classes()`)).map((r) => r.name)).toEqual(['Instructed']);
    await db.exec(readFileSync('supabase/instructors.sql', 'utf8')); // and it can be put back
  });
});
