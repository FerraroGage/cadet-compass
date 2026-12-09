import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { parseTime, upcoming, dueNow, message } from './reminders';

const d = (s: string) => new Date(s); // local time, no zone suffix
const day = (x: Date) => x.toLocaleDateString('en-CA');
const hm = (x: Date) => x.toTimeString().slice(0, 5);

describe('parseTime', () => {
  it('reads 24-hour HH:MM', () => {
    expect(parseTime('07:30')).toEqual([7, 30]);
    expect(parseTime('23:59')).toEqual([23, 59]);
    expect(parseTime('00:00')).toEqual([0, 0]);
  });
  it('turns down anything else', () => {
    for (const t of ['7:30', '24:00', '12:60', '', 'noon', undefined, null]) expect(parseTime(t)).toBeNull();
  });
});

describe('upcoming', () => {
  it('starts today when the time is still ahead and the goal is not done', () => {
    const t = upcoming(d('2026-12-09T08:00:00'), '19:00', false);
    expect(t).toHaveLength(14);
    expect(day(t[0])).toBe('2026-12-09');
    expect(hm(t[0])).toBe('19:00');
    expect(day(t[13])).toBe('2026-12-22');
  });
  it('starts tomorrow once the goal is done', () => {
    expect(day(upcoming(d('2026-12-09T08:00:00'), '19:00', true)[0])).toBe('2026-12-10');
  });
  it('starts tomorrow once the time has passed', () => {
    expect(day(upcoming(d('2026-12-09T19:00:00'), '19:00', false)[0])).toBe('2026-12-10');
  });
  it('keeps the same wall-clock time every day, across month ends', () => {
    const t = upcoming(d('2026-12-30T20:00:00'), '06:45', false, 4);
    expect(t.map(day)).toEqual(['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    expect(new Set(t.map(hm))).toEqual(new Set(['06:45']));
  });
  it('is empty for a bad time', () => {
    expect(upcoming(d('2026-12-09T08:00:00'), 'x', false)).toEqual([]);
  });
});

describe('dueNow', () => {
  const on = { on: true, time: '19:00' };
  it('is owed after the time, once a day, and not after the goal', () => {
    expect(dueNow(d('2026-12-09T19:05:00'), on, false, null)).toBe(true);
    expect(dueNow(d('2026-12-09T18:59:00'), on, false, null)).toBe(false);
    expect(dueNow(d('2026-12-09T19:05:00'), on, true, null)).toBe(false);
    expect(dueNow(d('2026-12-09T19:05:00'), on, false, '2026-12-09')).toBe(false);
    expect(dueNow(d('2026-12-09T19:05:00'), on, false, '2026-12-08')).toBe(true);
    expect(dueNow(d('2026-12-09T19:05:00'), { ...on, on: false }, false, null)).toBe(false);
  });
});

describe('message', () => {
  it('names the daily items', () => {
    expect(message(10).body).toBe('Your 10 items for today are ready in Cadet Compass.');
    expect(message(1).body).toContain('1 item for');
  });
});

describe('the service worker script', () => {
  const self: Record<string, unknown> = { addEventListener: () => {} };
  runInNewContext(readFileSync(new URL('../../public/reminders-sw.js', import.meta.url), 'utf8'), { self, Date, String, Number, indexedDB: {} });
  const swDue = self.ccReminderDue as (n: Date, r: unknown, done: boolean, shown: string | null) => boolean;
  it('decides the same way as the app', () => {
    const times = ['2026-12-09T06:00:00', '2026-12-09T19:00:00', '2026-12-09T23:59:00', '2026-12-10T00:01:00'].map(d);
    const reminders = [{ on: true, time: '19:00' }, { on: true, time: '06:00' }, { on: false, time: '19:00' }, { on: true, time: 'bad' }];
    for (const now of times) for (const r of reminders) for (const done of [false, true]) for (const shown of [null, '2026-12-09']) {
      expect(swDue(now, r, done, shown)).toBe(dueNow(now, r, done, shown));
    }
  });
  it('does nothing without a saved setting', () => {
    expect(swDue(d('2026-12-09T20:00:00'), undefined, false, null)).toBe(false);
  });
});
