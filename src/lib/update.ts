// In-app updates for the Android APK. The app asks GitHub for the latest release; if it is newer than the
// installed version, the native side downloads the APK and opens Android's installer. Android still asks the
// cadet to tap Install, and refuses a file signed with a different key. The website updates itself, so this
// only runs inside the APK.
import { registerPlugin } from '@capacitor/core';
import { inApk } from './apk';

export const REPO = 'FerraroGage/cadet-compass';
const LATEST = `https://api.github.com/repos/${REPO}/releases/latest`;
const DOWNLOADS = `https://github.com/${REPO}/releases/download/`.toLowerCase();
const CHECKED = 'cc-update-checked';
const SKIPPED = 'cc-update-skipped';

interface Native {
  info(): Promise<{ versionName: string; versionCode: number; canInstall: boolean }>;
  openInstallSettings(): Promise<void>;
  install(o: { url: string }): Promise<void>;
}
export const native = registerPlugin<Native>('AppUpdate');

export interface Release { version: string; url: string; size: number; current: string }

/** "v0.11.2" or "0.11.2" as numbers; anything else (a dev or test build) is null. */
export function parseVersion(v: string | null | undefined): number[] | null {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec((v ?? '').trim());
  return m ? m.slice(1).map(Number) : null;
}
export function newer(a: number[], b: number[]): boolean {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

interface GhRelease { tag_name?: string; draft?: boolean; prerelease?: boolean; assets?: { name?: string; browser_download_url?: string; size?: number }[] }
/** The release's APK, if the release is newer than `current` and its file comes from this repository's releases. */
export function pickUpdate(rel: GhRelease, current: string): Release | null {
  const have = parseVersion(current), got = parseVersion(rel.tag_name);
  if (!have || !got || rel.draft || rel.prerelease || !newer(got, have)) return null;
  const apk = rel.assets?.find((a) => a.name?.toLowerCase().endsWith('.apk') && a.browser_download_url?.toLowerCase().startsWith(DOWNLOADS));
  return apk ? { version: got.join('.'), url: apk.browser_download_url!, size: apk.size ?? 0, current: have.join('.') } : null;
}

/** Asks GitHub for the latest release. With `daily`, at most once a day and not for a version the cadet put off. */
export async function checkForUpdate(daily = false): Promise<Release | null> {
  if (!inApk()) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (daily && localStorage.getItem(CHECKED) === today) return null;
  const { versionName } = await native.info();
  const res = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' } });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}.`);
  localStorage.setItem(CHECKED, today);
  const found = pickUpdate(await res.json(), versionName);
  if (daily && found && localStorage.getItem(SKIPPED) === found.version) return null;
  return found;
}
export const skipVersion = (v: string) => localStorage.setItem(SKIPPED, v);
export const installedVersion = async () => (inApk() ? (await native.info()).versionName : null);
