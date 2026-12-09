import { test, expect, vi } from 'vitest';
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: {} }));
vi.mock('./store.svelte', () => ({ app: {}, today: () => '', streak: () => 0 }));
const { reminderPlan } = await import('./remind');

const base = { time: '18:00', doneToday: false, goal: 10, streak: 4 };

test('a week of reminders, today first while it is still ahead', () => {
  const plan = reminderPlan({ ...base, now: new Date(2026, 11, 8, 9, 0) });
  expect(plan).toHaveLength(7);
  expect(plan[0].at).toEqual(new Date(2026, 11, 8, 18, 0));
  expect(plan[0].title).toBe('Keep your 4-day streak');
  expect(plan[1].title).toBe('Time to study');
});

test('today is skipped once the goal is met or the time has passed', () => {
  expect(reminderPlan({ ...base, doneToday: true, now: new Date(2026, 11, 8, 9, 0) })[0].at).toEqual(new Date(2026, 11, 9, 18, 0));
  expect(reminderPlan({ ...base, now: new Date(2026, 11, 8, 19, 0) })[0].at).toEqual(new Date(2026, 11, 9, 18, 0));
});

test('event reminders 3 days and 1 day before, only if still ahead', () => {
  const plan = reminderPlan({ ...base, now: new Date(2026, 11, 8, 9, 0), eventType: 'Inspection', eventDate: '2026-12-10' });
  const ev = plan.filter((n) => n.id >= 200);
  expect(ev.map((n) => n.title)).toEqual(['Inspection in 1 day']);
  expect(ev[0].at).toEqual(new Date(2026, 11, 9, 18, 0));
  expect(new Set(plan.map((n) => n.id)).size).toBe(plan.length);
});
