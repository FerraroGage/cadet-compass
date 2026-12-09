// Daily study reminders, at a time the cadet picks, skipped on days the daily goal is already done.
// Android app: real notifications that Android shows on time even when the app is closed. The next two weeks are
//   scheduled ahead and rescheduled every time the app opens, so a cadet who stops opening it stops being reminded.
// Website: there is no server to send pushes, so a browser shows the reminder while the app is open, and an installed
//   Chrome app also checks now and then in the background (public/reminders-sw.js). Best effort, and the screen says so.
import { LocalNotifications } from '@capacitor/local-notifications';
import { inApk } from './apk';

/** `time` is local wall-clock time, "HH:MM". */
export interface Reminder { on: boolean; time: string }

const DAYS_AHEAD = 14;
const FIRST_ID = 7001; // notification ids 7001 to 7014 belong to study reminders
const CHANNEL = 'study';
const SYNC_TAG = 'cc-study-reminder';
export const OPEN_ROUTE = '#/cards';

export function parseTime(t: string | null | undefined): [number, number] | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec((t ?? '').trim());
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/** That day at the reminder time, in local time. */
function at(day: Date, h: number, m: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m, 0, 0);
}

/** The coming reminder times: daily at `time`, from today unless today's time has passed or today's goal is done. */
export function upcoming(now: Date, time: string, doneToday: boolean, count = DAYS_AHEAD): Date[] {
  const hm = parseTime(time);
  if (!hm) return [];
  const first = at(now, ...hm);
  const start = !doneToday && first > now ? 0 : 1;
  return Array.from({ length: count }, (_, i) => at(new Date(now.getFullYear(), now.getMonth(), now.getDate() + start + i), ...hm));
}

/** Whether a reminder is owed right now: past today's time, goal not done, none shown today. Mirrored in reminders-sw.js. */
export function dueNow(now: Date, r: Reminder, doneToday: boolean, shownOn: string | null): boolean {
  const hm = parseTime(r.time);
  return !!hm && r.on && !doneToday && now >= at(now, ...hm) && shownOn !== now.toLocaleDateString('en-CA');
}

export function message(items: number) {
  return { title: 'Time to study', body: `Your ${items} ${items === 1 ? 'item' : 'items'} for today are ready in Cadet Compass.` };
}

export type Permission = 'granted' | 'denied' | 'prompt' | 'unsupported';

export async function permission(): Promise<Permission> {
  if (inApk()) {
    const { display } = await LocalNotifications.checkPermissions();
    return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'prompt';
  }
  if (!('Notification' in window)) return 'unsupported';
  return Notification.permission === 'default' ? 'prompt' : Notification.permission;
}

/** Asks once. Android 13 and later, and browsers, show their own prompt; after a "no" only the device settings can change it. */
export async function askPermission(): Promise<Permission> {
  if (inApk()) {
    const { display } = await LocalNotifications.requestPermissions();
    return display === 'granted' ? 'granted' : 'denied';
  }
  if (!('Notification' in window)) return 'unsupported';
  const got = await Notification.requestPermission();
  return got === 'default' ? 'prompt' : got;
}

let timer: ReturnType<typeof setTimeout> | undefined;

/**
 * Brings the device in line with the setting. Called on start, when the setting changes,
 * and when today's goal is reached (so today's reminder is dropped).
 */
export async function applyReminder(r: Reminder, items: number, doneToday: boolean, still: { doneToday: () => boolean; shownOn: () => string | null; markShown: () => unknown }) {
  const on = r.on && !!parseTime(r.time) && (await permission()) === 'granted';
  const times = on ? upcoming(new Date(), r.time, doneToday) : [];
  if (inApk()) return scheduleAndroid(times, items);

  clearTimeout(timer);
  await periodicSync(on);
  if (!times.length) return;
  // Only the next one: the page re-arms after it fires, and a new day or a finished goal re-applies anyway.
  const wait = times[0].getTime() - Date.now();
  if (wait > 2 ** 31 - 1) return; // setTimeout cannot wait that long; the next start re-arms it
  timer = setTimeout(async () => {
    if (dueNow(new Date(), r, still.doneToday(), still.shownOn())) {
      await showWeb(items);
      await still.markShown();
    }
    void applyReminder(r, items, still.doneToday(), still);
  }, Math.max(0, wait) + 1000);
}

async function scheduleAndroid(times: Date[], items: number) {
  const ids = Array.from({ length: DAYS_AHEAD }, (_, i) => ({ id: FIRST_ID + i }));
  await LocalNotifications.cancel({ notifications: ids });
  if (!times.length) return;
  await LocalNotifications.createChannel({ id: CHANNEL, name: 'Study reminders', description: 'A daily nudge at the time you picked', importance: 3 });
  const { title, body } = message(items);
  await LocalNotifications.schedule({
    notifications: times.map((t, i) => ({
      id: FIRST_ID + i, title, body, channelId: CHANNEL, smallIcon: 'ic_stat_compass', iconColor: '#16324f',
      // Inexact on purpose: a few minutes late is fine for a study nudge, and exact alarms need a separate permission.
      schedule: { at: t, allowWhileIdle: true }, isExactNotification: false,
      extra: { route: OPEN_ROUTE },
    })),
  });
}

/** Tapping a reminder in the Android app opens today's cards. */
export function onReminderTap() {
  if (!inApk()) return;
  void LocalNotifications.addListener('localNotificationActionPerformed', (a) => {
    if (a.notification.extra?.route === OPEN_ROUTE) location.hash = OPEN_ROUTE;
  });
}

async function showWeb(items: number) {
  const { title, body } = message(items);
  const options = { body, icon: './icons/icon-192.png', badge: './icons/icon-192.png', tag: SYNC_TAG, data: { route: OPEN_ROUTE } };
  // Chrome on Android only shows notifications through the service worker; desktop browsers take either.
  const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
  if (reg) await reg.showNotification(title, options);
  else new Notification(title, options);
}

interface PeriodicSync { register(tag: string, o: { minInterval: number }): Promise<void>; unregister(tag: string): Promise<void> }
/** Installed Chrome apps only. Chrome decides how often it really runs, often a few times a day at most. */
async function periodicSync(on: boolean) {
  try {
    if (!('serviceWorker' in navigator)) return;
    const reg = await navigator.serviceWorker.getRegistration();
    const sync = (reg as (ServiceWorkerRegistration & { periodicSync?: PeriodicSync }) | undefined)?.periodicSync;
    if (!sync) return;
    if (!on) return await sync.unregister(SYNC_TAG);
    const st = await navigator.permissions.query({ name: 'periodic-background-sync' as PermissionName });
    if (st.state === 'granted') await sync.register(SYNC_TAG, { minInterval: 60 * 60 * 1000 });
  } catch { /* not supported here: reminders still show while the app is open */ }
}
