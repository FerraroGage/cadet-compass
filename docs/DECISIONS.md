# Decisions

Why the app is built the way it is. Each entry is still in force. If a decision changes, edit its entry and say why. Don't add a new log entry under it.

## Building it

- **A static web app, with the same build wrapped for Android.** Vite and Svelte 5, with no server of our own. Capacitor 8 builds the APK. The website is built from the `cadet-compass` branch.
- **Spaced repetition is SM-2, written in `src/lib/srs.ts`.** It's short, tested, and has no dependencies. If review load ever needs tuning, FSRS can replace it.
- **TypeScript stays on 6** until svelte-check accepts 7.
- **Commits are small, with one-line messages.**

## Study content

- **Nothing is made up.** Every fact names its publication, publisher, link, page or paragraph, edition, and the date it was checked. A fact that can't be confirmed from an official publication is marked `verify` or left out.
- **`verify` facts are shown with a note and never quizzed.** Office holders more than 30 days past their check are treated the same way. A wrong name in a quiz is worse than a missing one.
- **No song lyrics.** For example, the Marines' Hymn is left out.
- **Each program shows only what its own sourced content supports.** A game or tool that needs a list a program doesn't have, such as a ribbon order or a chain of command, is hidden for that program. The uniform tools need Marine Corps measurements, so they're Marine Corps only. Drill is missing for Space Force and Coast Guard until it's sourced.
- **Content is signed on the owner's machine and committed.** CI only checks the signature. The private key never goes to GitHub. The bundle is stored in IndexedDB and its signature is checked again on every start. Data in it is never run as code.
- **Wrong answers come from other answers in the same group**, because those are what cadets really mix up. No question bank was copied.
- **Most Marine Corps handbook facts come from the 2007 Cadet Handbook PDF on mcjrotc.marines.mil.** It's undated, so facts cite the file date. Drill comes from MCO 5060.20 (15 May 2019).

## How studying works

- **Home has one main button: today's session.** It's a 3-question warm-up, then due cards and new cards up to the daily goal, then 5 questions on the module that matters most right now.
- **The study path is the same for every program:** cadet ranks, then the program's own service, then its sister service, then everything else. Marine Corps and Navy pair up, and so do Air Force and Space Force.
- **Questions are capped at the cadet's year.** Easier questions are fine, harder ones aren't. New cadets and year one get basic and standard. Year two gets standard. Years three and four get standard and hard. The placement test starts at the year's level.
- **The daily goal is a number of cards** (5, 10, 15 or 20, default 10). The profile field is still called `minutes` so saved profiles keep loading.
- **An inspection, board or competition date is set in Edit profile.** In the last 14 days, that event's subjects come first. Inspection is uniform and ribbons; promotion board is knowledge, chain and ranks; competition is drill and knowledge.
- **Level locks are only on the order games** (Seniority Ladder, Rack Builder, Chain Builder). Study tools like the custom quiz and the mock board are always open.
- **The order games use Up and Down buttons, not drag and drop,** so they work with a keyboard and a screen reader.
- **The mock board scores 2, 1 or 0 per question.** That scale is ours. A unit's board may score differently, and the screen says so.
- **Drill has no rhythm or timing games, and no spoken audio.** The owner decided against audio. "Give the command" has the cadet say it out loud, then check it.

## Look and wording

- **A clean phone app, not training paperwork.** Flat cards and hairline borders, with light, dark, or match the device. No gradients, glow or emoji, no all-caps pill labels, and no slogans.
- **UI text is written the way a cadet would say it,** short and plain. A help line is there only when it says something the screen doesn't.
- **The accent color follows the cadet's program.** The program picker uses original letter marks in each service's colors, not the services' emblems.
- **Tap targets are at least 44px.** Reduced motion is respected, and the app works offline.

## Accounts and privacy

- **Accounts are optional, on the Supabase free tier.** A guest's data never leaves the device. Every table has row-level security. XP is worked out in the database (`award_xp`) from the event, never from a number the app sends.
- **Signing out clears the device,** so a shared school device doesn't hand one cadet's progress to the next. Synced data stays in the account.
- **Region is a state picked by hand.** There's no location lookup. It's set in Edit profile, not during setup.
- **Classes show only display names, avatars and XP this week.** Codes for linking classes work once, within a day.
- **Instructors see a detailed report (owner's call, 9 Dec 2026):** each cadet's progress, misses per subject, the 10 cards they miss most and quiz averages for this week and last. Only the instructor can remove themselves; cadets, the class owner included, can't.
- **"Report a mistake" is a plain email link** with the fact and version filled in. There's no backend for it.

## Android app

- **Updates come from GitHub releases.** The app downloads the APK and hands it to Android's installer, so the cadet still taps Install. Storage is kept, so the cadet stays signed in. If either app's signing certificates can't be read, the check leaves the decision to Android's installer, which refuses a file signed with a different key.
- **Version codes come from the CI run number,** so they only go up.
- **Study reminders are local notifications, scheduled on the phone.** Nothing is sent to a server. They're inexact (a few minutes late is fine), so the app doesn't ask for the exact-alarm permission. They're in the Android app only, and the website says so.

## Names and marks

- **The app is Cadet Compass,** from the owner's brand kit. The compass logo is never rotated or recolored. Some internal ids still say `ready-seats`, so saved data and the signed bundle keep working.
- **The Marine Corps emblem appears only in ribbon devices and the Sergeant Major of the Marine Corps insignia,** to show what cadets wear. It's a Marine Corps trademark, used without endorsement. Check with the Marine Corps Trademark Licensing Office before any wider release.

## Open questions

1. **Handbook edition.** If your SMI has a newer Cadet Handbook than the 2007 file, the handbook facts should be rechecked against it.
2. **XP backdating SQL** is in the project folder and hasn't been run on the live database.
3. **Drill for other programs.** Only the Marine Corps has foot-by-foot command facts. Army, Navy and Air Force need them from their own drill manuals, with page references.
4. **Army year-one cadets** get few cadet rank items, because the content rates most Army cadet enlisted insignia as hard.
5. **Ribbon order and chain of command** aren't sourced for every program, so Rack Builder and Chain Builder are hidden where they're missing.
6. **About** has a placeholder for a note from the owner.
