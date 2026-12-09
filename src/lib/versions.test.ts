import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { VERSIONS } from './versions';

const num = (v: string) => v.split('.').map(Number);
const newer = (a: string, b: string) => { const [x, y] = [num(a), num(b)]; for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

test('the newest entry is the version in package.json, so a bump always comes with notes', () => {
  expect(VERSIONS[0].version).toBe(JSON.parse(readFileSync('package.json', 'utf8')).version);
});

test('versions go down the list, newest first, each with a date and at least one change', () => {
  for (let i = 1; i < VERSIONS.length; i++) {
    expect(newer(VERSIONS[i - 1].version, VERSIONS[i].version)).toBe(true);
    expect(VERSIONS[i - 1].date >= VERSIONS[i].date).toBe(true);
  }
  for (const v of VERSIONS) {
    expect(v.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(v.changes.length).toBeGreaterThan(0);
  }
});
