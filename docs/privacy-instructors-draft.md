# Privacy Policy change for instructors: draft

Status: approved by the owner on 9 December 2026 and added to the app as the 2026-12-09 Privacy Policy and Terms.

Before `supabase/instructors.sql` is run on the live database, this wording goes into `src/legal/privacy.ts` as a new version above the current one (2 December 2026), dated the day it goes live. Users then see the instructor features and the policy that describes them at the same time.

## Section 3, the Classes paragraph

**Now:**

> Other members of a class see only your display name, your avatar and the XP you earned that week. They never see your email, your region, your answers or your progress.

**New:**

> Other members of a class see only your display name, your avatar and the XP you earned that week. They never see your email, your region, your answers or your progress.
>
> A class can also have up to 3 instructors. The cadet who runs the class adds an instructor by giving them a one-time code, and every member can see the instructors' display names. An instructor is not a member and is not on the leaderboard. For each member, an instructor sees: display name and avatar, XP earned that week, how many of the last 7 days you studied, the last day you studied, how many cards you have learned and how many are due, how many cards you have learned and missed in each subject, the subject where you have missed the most, the 10 cards you have missed most and how many times, and your average quiz score this week and last week, with how many quizzes you took. An instructor never sees your email, your region or your year in the program. The App cannot check that an instructor really works for your program; the cadet who runs the class vouches for them. Only the instructor can remove themselves from a class. Cadets, including the cadet who runs the class, cannot remove an instructor, but if the cadet who runs the class deletes the class, its instructors are removed with it. Leaving the class removes you from its instructor report.

## Section 7, Deleting your data

Add to the Classes line:

> If you are an instructor, choose Stop being an instructor here on the Instructor view. Deleting your account removes you as an instructor from every class.

## Section 8, Security

Add after "...the server checks that the account belongs to that class first.":

> The instructor report works the same way: the server checks that the account is an instructor of that class before it sends anything, and it sends only the study information listed in section 3.

## Terms of Service

Add one line to section 4, Eligibility and accounts:

> If you are added as an instructor, use the class report only to help the cadets in that class study, and don't share it outside the class.
