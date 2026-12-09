import { test, expect } from 'vitest';
import { capOf, studyPath, nextStep, withEvent, daysTo } from './path';
import type { Fact } from './bundle';

const f = (id: string, group: string, difficulty: 1 | 2 | 3, module = 'ranks') => ({ id, group, difficulty, module, a: id, q: id, text: '', branch: ['usmc'] }) as unknown as Fact;

test('the year sets the hardest item, never above it', () => {
  expect(capOf({ level: 'New cadet' })).toEqual({ min: 1, max: 2 });
  expect(capOf({ level: 'LE-I' })).toEqual({ min: 1, max: 2 });
  expect(capOf({ level: 'LE-II' })).toEqual({ min: 2, max: 2 });
  expect(capOf({ level: 'LE-IV' })).toEqual({ min: 2, max: 3 });
  expect(capOf({ level: 'Year 3' })).toEqual({ min: 2, max: 3 });
  expect(capOf({ level: '', experience: 1 })).toEqual({ min: 1, max: 2 });
});

test('cadet ranks, then the service, then the sister service, then the rest', () => {
  const pool = [f('n1', 'ins-navy-enlisted', 2), f('k1', 'x', 1, 'knowledge'), f('m1', 'ins-usmc-officer', 2), f('c1', 'ins-cadet-enlisted', 2), f('hard', 'ins-cadet-officer', 3)];
  const steps = studyPath('usmc', pool, capOf({ level: 'LE-I' }), {});
  expect(steps.map((s) => s.key)).toEqual(['cadet', 'usmc', 'navy', 'knowledge']);
  expect(steps[0].facts.map((x) => x.id)).toEqual(['c1']); // the hard item is left out for year one
  expect(nextStep(steps)!.key).toBe('cadet');
  const after = studyPath('usmc', pool, capOf({ level: 'LE-I' }), { c1: { ef: 2.5, interval: 1, reps: 1, lapses: 0, due: '2030-01-01' } });
  expect(nextStep(after)!.key).toBe('usmc');
  expect(studyPath('navy', pool, capOf({ level: 'LE-I' }), {}).map((s) => s.key).slice(0, 3)).toEqual(['cadet', 'navy', 'usmc']);
});

test('an event within two weeks puts its modules first', () => {
  const order = ['ranks', 'ribbons', 'chain', 'uniform', 'drill', 'knowledge', 'regulations'] as const;
  expect(withEvent([...order], 'Inspection', 10).slice(0, 2)).toEqual(['uniform', 'ribbons']);
  expect(withEvent([...order], 'Competition', 14).slice(0, 2)).toEqual(['drill', 'knowledge']);
  expect(withEvent([...order], 'Inspection', 15)).toEqual([...order]);
  expect(withEvent([...order], 'Promotion board', null)).toEqual([...order]);
  expect(daysTo('2026-12-01', '2026-12-09')).toBeNull();
  expect(daysTo('2026-12-19', '2026-12-09')).toBe(10);
});

test('event modules go ahead of the rank steps', () => {
  const pool = [f('c1', 'ins-cadet-enlisted', 2), f('u1', 'x', 1, 'uniform'), f('k1', 'x', 1, 'knowledge')];
  const steps = studyPath('usmc', pool, capOf({ level: 'LE-I' }), {}, ['knowledge', 'uniform'] as never, ['uniform']);
  expect(steps.map((s) => s.key)).toEqual(['uniform', 'cadet', 'knowledge']);
});
