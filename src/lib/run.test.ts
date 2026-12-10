import { beforeEach, expect, test } from 'vitest';
import { saveRun, lastRun, clearRun } from './run';

const mem = new Map<string, string>();
beforeEach(() => {
  mem.clear();
  (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v), removeItem: (k: string) => mem.delete(k) };
});

test('keeps the latest run for a day, then forgets it', () => {
  expect(lastRun()).toBeNull();
  saveRun({ hash: '#/train/quiz?n=10', label: 'Quiz', at: Date.now(), data: { i: 2 } });
  expect(lastRun()?.data).toEqual({ i: 2 });
  saveRun({ hash: '#/x', label: 'Old', at: Date.now() - 2 * 864e5, data: null });
  expect(lastRun()).toBeNull();
  saveRun({ hash: '#/x', label: 'Q', at: Date.now(), data: null });
  clearRun();
  expect(lastRun()).toBeNull();
});

test('ignores junk in storage', () => {
  mem.set('cc-run', '{not json');
  expect(lastRun()).toBeNull();
  mem.set('cc-run', '{"label":"no hash","at":1}');
  expect(lastRun()).toBeNull();
});
