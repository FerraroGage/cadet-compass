# Cadet Compass

A free study app for JROTC cadets. It covers the things you get asked at inspections, promotion boards and knowledge tests: ranks, ribbons, chain of command, uniform, drill and general knowledge.

It's built by a Marine Corps JROTC cadet, so Marine Corps JROTC has the most content so far. Army, Navy, Air Force, Space Force and Coast Guard JROTC have ranks and early study material.

**Use it:** [ferrarogage.github.io/cadet-compass](https://ferrarogage.github.io/cadet-compass/) · [cadet-compass.pages.dev](https://cadet-compass.pages.dev) · [cadet-compass.netlify.app](https://cadet-compass.netlify.app) · [Android app (APK)](https://github.com/FerraroGage/cadet-compass/releases/latest)

<p>
  <img src="docs/screenshots/home.png" width="200" alt="Home screen with a quick rank question and the next study step">
  <img src="docs/screenshots/learn.png" width="200" alt="Learn screen with rank charts for cadet, Marine Corps and Navy ranks">
  <img src="docs/screenshots/play.png" width="200" alt="Play screen with Speed Round, Match Up and Rank Study games">
  <img src="docs/screenshots/quiz.png" width="200" alt="A quiz question showing Navy rank insignia">
</p>

## What's in it

- **A placement test** at setup that finds what you already know, so your first cards are the ones you need.
- **Flashcards that come back when you miss them** (spaced repetition), with a daily goal of 5 to 20 items.
- **Rank study** for cadet ranks and the ranks of the service your program studies, with insignia pictures.
- **Games:** Speed Round, Match Up, ordering the chain of command, a radio check and a uniform inspection.
- **Uniform tools:** a ribbon rack builder that puts your ribbons in order of precedence, a placement guide with measurements, an inspection checklist and a sizing calculator.
- **Drill commands:** which foot each command falls on and what to do.
- **Classes and leaderboards** if you make an account. Your instructor or cadet leader can make a class and share a code.

Works offline after the first load. You can use it as a guest and nothing leaves your phone.

## Where the facts come from

Every question is tied to a source, mostly the program's own cadet handbook or field manual and the service's own orders (for example the MCJROTC Cadet Handbook and MCO 5060.20 for drill). Each fact in [`content/`](content/) lists its source, page and the date it was last checked. Anything I couldn't confirm is marked "Not verified" in the app and never shows up in a quiz. Notes on what was checked are in [`docs/audit/`](docs/audit/).

If you find something wrong, [open an issue](https://github.com/FerraroGage/cadet-compass/issues) with the page or order that says otherwise.

## Install

- **Android:** download the `.apk` from the [latest release](https://github.com/FerraroGage/cadet-compass/releases/latest) and open it. The app checks for new releases and updates itself after you tap Install.
- **iPhone and iPad:** open the website in Safari, tap Share, then Add to Home Screen.
- **School Chromebook:** use the website. If one address is blocked, try another. An account works on all of them; a guest profile stays on the address it was made on.

## Privacy

As a guest, your profile and progress are stored only on your device. With an account, your display name, avatar, program, progress and XP are stored so they follow you to other devices, and you can delete your account from Settings at any time. No ads, no tracking, and nothing is sold. The full [Privacy Policy](src/legal/privacy.ts) and [Terms of Service](src/legal/terms.ts) are in the app under Settings.

## Not official

Cadet Compass is an unofficial study aid. It is not affiliated with or endorsed by the Department of War, any military service or any JROTC program. Always check with your instructor. The Marine Corps eagle, globe and anchor appears only as a drawn ribbon device, to show how cadet ribbons are worn; it is a trademark of the U.S. Marine Corps, used without endorsement.

## Working on it

The app is Svelte and TypeScript, built with Vite, with an optional Supabase backend for accounts and Capacitor for the Android build. Setup, content editing and release steps are in [docs/DEVELOPING.md](docs/DEVELOPING.md).

Made by Gage A. Pierce, Kellogg, Idaho. Contact: piercegage19@gmail.com
