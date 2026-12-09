// Study reminders in the Android app. Notifications are scheduled on the phone itself: nothing is sent
// to a server. The plan is rebuilt whenever the app opens, the daily goal is met, or a setting changes.
import { LocalNotifications } from '@capacitor/local-notifications';
import { inApk } from './apk';
import { app, today, streak } from './store.svelte';

export interface Note { id: number; at: Date; title: string; body: string }
interface Input { now: Date; time: string; doneToday: boolean; goal: number; streak: number; eventType?: string; eventDate?: string }

const DAYS = 7; // enough to keep reminding a cadet who has not opened the app for a week
const at = (day: Date, time: string, plus = 0) => {
  const [h, m] = time.split(':').map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate() + plus, h, m);
};

/** The next week of reminders. Today is skipped once the goal is met or the time has passed. */
export function reminderPlan(i: Input): Note[] {
  const out: Note[] = [];
  for (let n = 0; n < DAYS; n++) {
    const when = at(i.now, i.time, n);
    if (when <= i.now || (n === 0 && i.doneToday)) continue;
    // Only the first reminder can promise the streak: after a missed day it is gone.
    const first = !out.length;
    out.push({ id: 100 + n, at: when, title: first && i.streak ? `Keep your ${i.streak}-day streak` : 'Time to study',
      body: `${i.goal} items today. A few minutes keeps your cards fresh.` });
  }
  if (i.eventType && i.eventDate) {
    for (const ahead of [3, 1]) {
      const d = new Date(i.eventDate + 'T00:00:00');
      const when = at(d, i.time, -ahead);
      if (when > i.now) out.push({ id: 200 + ahead, at: when, title: `${i.eventType} in ${ahead} ${ahead === 1 ? 'day' : 'days'}`, body: 'Run a quick check to see where you stand.' });
    }
  }
  return out;
}

/** Replaces every scheduled reminder with the current plan, or clears them when reminders are off. */
export async function scheduleReminders(on: boolean, i: Omit<Input, 'now'>) {
  if (!inApk()) return;
  const pending = await LocalNotifications.getPending();
  if (pending.notifications.length) await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
  if (!on) return;
  const notes = reminderPlan({ ...i, now: new Date() });
  if (notes.length) await LocalNotifications.schedule({ notifications: notes.map(({ id, title, body, at }) => ({ id, title, body, schedule: { at, allowWhileIdle: true } })) });
}

/** Asks Android for permission. False when the cadet says no. */
export async function allowReminders() {
  if (!inApk()) return false;
  const p = await LocalNotifications.requestPermissions();
  return p.display === 'granted';
}

/** Rebuilds the plan from what is saved on this device. A failure only means no reminder; the app carries on. */
export function refreshReminders() {
  const goal = app.profile?.minutes || 10;
  return scheduleReminders(app.remind, { time: app.remindAt, doneToday: (app.days[today()] ?? 0) >= goal, goal, streak: streak(), eventType: app.profile?.eventType, eventDate: app.profile?.eventDate }).catch(() => {});
}
