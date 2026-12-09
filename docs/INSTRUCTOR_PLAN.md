# Instructor view: plan

Status: built on branch `phase4-instructor` using the recommended choices below. The SQL has not been run on the live database.

## What it is for

An instructor (SMI, AI, NSI or ASI) can see how their cadets are studying, without the cadets' emails, regions or answers. It builds on Classes, which already exist.

## Who counts as an instructor

The app can't check that someone really is an instructor. So the cadet who runs a class decides:

1. The class owner taps **Add an instructor**, and the app shows a one-time instructor code. It works once, within a day, the same way link codes do.
2. The instructor makes a free account and enters the code. They're now an instructor of that class.
3. An instructor isn't a member. They don't appear on the leaderboard and earn nothing.
4. Every member can see who the instructors are, by display name. Only the instructor can remove themselves; cadets, the owner included, cannot (owner decision, 9 Dec 2026).

Limits: 3 instructors a class. One person can be an instructor of up to 10 classes. Wrong codes count toward the existing limit of 10 an hour.

## What the instructor sees

A class report, one row per cadet:

| Shown | Where it comes from |
| --- | --- |
| Display name and avatar | profiles |
| XP this week | the same `week_points` the leaderboard uses |
| Days studied in the last 7 | days with an XP event |
| Last day studied | latest XP event |
| Cards learned, and cards due now | progress (reps of 1 or more; due date today or earlier) |
| Cards learned per module | progress, grouped by the module in the fact id (`usmc.drill.x` is drill) |
| The module with the most misses | the sum of lapses per module |

It also shows a class summary row with totals and averages.

**Not shown:** email, account id, region, level, individual answers, quiz scores, placement results, or which cards were missed. Totals per module are the finest detail. The report counts only what the server already has. Guests aren't in classes, so they never appear.

## Database (new file `supabase/instructors.sql`)

The new file runs after `schema.sql`, and running it twice is safe.

- **Table `class_instructors`** (class_id, user_id, added_at), with a unique (class_id, user_id) pair. Row-level security is on, with no policies, and all privileges are revoked, the same as the other class tables.
- **Columns on `classes`:** `instructor_code` and `instructor_expires`, using the existing code format.
- **Wrong codes** use the existing `code` attempts, so they share the 10-an-hour limit. `class_attempts` is unchanged.
- **Progress is read defensively.** A cadet's app writes their own card rows, so the report reads numbers and dates through `safe_int` and `safe_date`. One bad row can't break the class report.
- **Functions:** each is `security definer` with `search_path = ''`, and each checks `auth.uid()` first.
  - `make_instructor_code(class)`: owner only. Returns a new code and replaces any old one.
  - `become_instructor(code)`: uses the code once, checks the limits, and refuses the owner and existing members.
  - `instructor_classes()`: the classes the caller teaches.
  - `class_report(class)`: instructors of that class only. Returns the rows described above.
  - `list_instructors(class)`: members and instructors. Returns instructors' display names only.
  - `remove_instructor(class, instructor)`: the instructor removing themselves only.
  - `my_classes()` is unchanged. Instructors get their classes from `instructor_classes()`.
- **Deleting an account** removes its instructor rows through `on delete cascade`, and deleting a class removes them too.
- **Grants:** execute only to `authenticated`, revoked from `public` and `anon`.

## Rollback (new file `supabase/instructors-rollback.sql`)

This file drops the nine functions (six the app calls, three helpers), the `class_instructors` table and the two `classes` columns. Nothing in `schema.sql` depends on these, so a rollback leaves Classes working.

## Tests (added to `supabase/schema.test.ts`, run in PGlite)

These attacks must fail:

- Anyone reading or changing `class_instructors` directly, whether signed in or not.
- A member, a non-member or a guest calling `class_report`.
- Using an instructor code twice, after a day, or for another class.
- A non-owner making an instructor code.
- Adding a fourth instructor, or teaching an 11th class.
- Guessing codes past the limit of 10 an hour.

These rules must hold:

- The report has no email, region or level column, and no row for anyone outside the class.
- An instructor isn't on the leaderboard.
- Removing a member removes their report row.
- Deleting an instructor's account removes them from every class.
- Running both files twice works, and the rollback leaves the existing class tests passing.

## App

- **Classes:**
  - The owner gets "Add an instructor", which shows the code, and a list of instructors (no Remove button).
  - Members see "Instructors: [names]".
  - The join screen gets one line: "Your instructor can see your progress, quiz averages and the cards you miss most."
- **New screen `#/teach`:** classes taught, then the report table with sorting. It's reached from Classes as "I'm an instructor: enter a code".
- `backend.ts` gets wrappers for the new functions, in the same style as the class calls.

## Privacy Policy and Terms

The Privacy Policy now says class members "never see your progress", which won't be true for instructors. A new policy version is needed that says what instructors see, with the date. Following the existing rule, it's added above the old one. The Terms may need one line on instructors. I'll write both as drafts for you to approve.

## Not included

- No messages, assignments or announcements to cadets.
- No export to a file. The report is on screen only.
- No proof that an instructor is real. The class owner vouches for them.

## Decisions for you

1. **Who adds an instructor.** I recommend the cadet class owner, with a code. The other option: instructors make their own class, and cadets join it.
2. **What's shown.** I recommend the table above. Should the module with the most misses be included, or is that too much?
3. **Telling cadets.** I recommend a notice on join plus the instructor list visible to everyone. The other option: each cadet has to opt in before an instructor sees their row.

After you approve, I'll build it on branch `phase4-instructor`: SQL, rollback, tests and app screens. Nothing runs against the live database.
