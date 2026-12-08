# Developing Cadet Compass

Setup, content workflow and release notes for working on the app. For what the app is, see the [README](../README.md).

## Accounts (optional, free)

The app runs guest-only until you connect a Supabase project (free tier).

1. Create a project at supabase.com.
2. SQL Editor: paste and run `supabase/schema.sql`.
3. Authentication > Providers: Email is on by default. For Google, turn on the Google provider and add a Google OAuth client ID and secret (Google Cloud Console, free).
4. Authentication > URL Configuration: set Site URL to where the app is hosted, and add `http://localhost:5173` and `http://localhost:4173` to the redirect URLs for local testing.
5. Copy `.env.example` to `.env` and fill in the project URL and anon key. Rebuild.
6. For the published site and the APK: GitHub repo > Settings > Secrets and variables > Actions > Variables, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (both are public values). Add the site's address and `https://localhost` (the APK) to the redirect URLs.

Supabase settings worth turning on (all free):

- Authentication > Sign In / Providers > Email: keep "Confirm email" on, and set the minimum password length to 8.
- Authentication > URL Configuration: list only the app's own addresses as redirect URLs. Any other address could receive sign-in links.
- Authentication > Attack Protection: turn on CAPTCHA (Cloudflare Turnstile is free) once the app sends a CAPTCHA token; until then leave it off or sign-up stops working.
- Project Settings > Data API: expose only the `public` schema.

Classes and leaderboards are in the same `schema.sql`. The class tables cannot be read or written by the app at all; every action is a database function that checks the caller first. `npm test` runs `supabase/schema.test.ts`, which loads the schema into a local Postgres set up like Supabase and tries to get around those rules. Run it after any change to the schema.

Never put the `service_role` key in this repo or in `.env`. XP is worked out in the database by `award_xp`; the app never sends a point value. Keep `src/lib/xp.ts` and `src/lib/names.ts` in step with the matching functions in `supabase/schema.sql`.

Brand files are in `brand/`. The logo is never rotated, recolored or stretched.

## Run it

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` then `npm run preview` | Production build, served locally (the service worker only exists here) |
| `npm test` | Unit tests: bundle signature and rollback, fact validation, scheduler, placement logic |
| `npm run check` | Type check |
| `npm run content:validate` | Fails on any fact without a source or verified-on date |
| `npm run content:sign` | Rebuilds and signs `public/content/bundle.json` (needs the private key) |
| `npm run content:check` | Confirms the committed bundle matches `content/` and its signature verifies (CI runs this) |

## Layout

```
content/schema/fact.schema.json   JSON Schema for a fact
content/usmc/*.json               Facts, one file per hub tab. This is the source of truth.
content/changelog.json            One entry per content version. Shown in the app as What Changed.
public/content/bundle.json, .sig  Signed bundle the app downloads. Built by content:sign. Committed.
scripts/                          validate, build-bundle (keygen, sign, check), check-officials
src/lib/                          bundle.ts (signature check), srs.ts (SM-2), quiz.ts (questions, placement), store.svelte.ts (state, storage)
src/screens/                      One file per screen (Onboarding, Hub, Learn, Train, Tools, Settings and the games)
src/legal/                        Terms of Service and Privacy Policy, every version kept
docs/DECISIONS.md                 Decision log, assumptions, open questions
```

## Changing content

1. Edit the JSON in `content/usmc/`. Every fact needs `source`, `edition`, `verified_on`, `confidence` and `review_tier`. If you cannot check something against an official publication, set `"confidence": "verify"` and leave `a` empty. The app shows it as "Not verified" and never quizzes it.
2. Add an entry with the next version number to `content/changelog.json`.
3. `npm run content:validate`, then `npm run content:sign`.
4. Commit `content/` and `public/content/` together and open a pull request.

The app rejects a bundle when the signature does not verify, when it was built for another app, or when its version is not higher than the one already on the device.

## The signing key

`keys/content-private.pem` is the Ed25519 private key. It is gitignored. Keep it offline with a backup. If it is lost or replaced, installed apps reject every later bundle until they also get a new app build with the new public key (`src/lib/content-key.ts`).

**Before public release, make a fresh key on a machine you trust** (`npm run content:keygen` after moving the old one away). The current key was made during development.

## Security and privacy

- No secrets in the repository. The Gemini key lives only in GitHub Actions secrets.
- Turn on in GitHub settings: secret scanning, push protection, Dependabot alerts, branch protection with required review on `main`, two-factor sign-in.
- The app talks only to its own origin, the account service (Supabase) when accounts are on, and, inside the Android app, GitHub's release list to look for updates. The Content-Security-Policy in `index.html` enforces that.
- `public/_headers` sets framing, HSTS and permissions headers on Cloudflare Pages. GitHub Pages cannot set headers.
- Content is data. All text is rendered as plain text; nothing downloaded is run or inserted as HTML.
- User data never goes to any AI service. The weekly job has no access to it.

## Weekly office-holder check

`.github/workflows/weekly-officials.yml` runs `scripts/check-officials.mjs` every Monday. It is a stub: the Gemini call is off until the repository variable `GEMINI_ENABLED` is `true`, with `GEMINI_MODEL` set and the secret `GEMINI_API_KEY` added. It writes a report and opens an issue. It never edits content.

## Android releases and in-app updates

Push a tag like `v0.11.0` and `.github/workflows/android.yml` builds a signed APK and attaches it to a GitHub release of that name. The version code is the workflow run number, so every release is higher than the one before.

Inside the APK, the app checks `releases/latest` once a day (and from Settings > App updates). If the tag is newer than the installed version, it downloads the release's APK and opens Android's installer. The native side (`android/app/src/main/java/app/cadetcompass/AppUpdatePlugin.java`) only downloads files from this repository's releases, and only installs a file with the same package name, a higher version code and the same signing key. Android asks once for "Install unknown apps" permission and then asks the user to tap Install for each update.

Keep the signing key (`ANDROID_KEYSTORE_BASE64` secret) safe. An APK signed with a different key cannot update an installed copy; users would have to uninstall first and would lose on-device guest progress.
