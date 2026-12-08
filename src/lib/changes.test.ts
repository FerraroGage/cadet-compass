import { describe, expect, test } from 'vitest';
import { unseenChanges, updateLine } from './changes';
import type { ChangeEntry } from './bundle';

const log: ChangeEntry[] = [
  { version: 9, date: '2026-11-25', branch: 'usmc', changes: ['a', 'b'] },
  { version: 11, date: '2026-12-02', branch: 'all', changes: ['c'] },
  { version: 10, date: '2026-12-02', branch: 'navy', changes: ['d'] },
  { version: 8, date: '2026-11-20', branch: 'usmc', changes: ['old'] },
];

describe('content update notice', () => {
  test('lists only newer entries for the cadet program, newest first', () => {
    expect(unseenChanges(log, 8, 'usmc').map((c) => c.version)).toEqual([11, 9]);
    expect(unseenChanges(log, 8, 'navy').map((c) => c.version)).toEqual([11, 10]);
  });
  test('says nothing on a fresh install or once everything is seen', () => {
    expect(unseenChanges(log, 0, 'usmc')).toEqual([]);
    expect(unseenChanges(log, 11, 'usmc')).toEqual([]);
  });
  test('counts the change lines in plain words', () => {
    expect(updateLine(unseenChanges(log, 8, 'usmc'), 'Marine Corps JROTC')).toBe('3 changes to Marine Corps JROTC content since you last looked.');
    expect(updateLine(unseenChanges(log, 9, 'navy').slice(0, 1), 'Navy JROTC')).toBe('1 change to Navy JROTC content since you last looked.');
    expect(updateLine([], 'Navy JROTC')).toBe('');
  });
});
