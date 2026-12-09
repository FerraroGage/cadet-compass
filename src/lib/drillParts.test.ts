import { test, expect } from 'vitest';
import { calls, cadence } from './drillParts';
import type { Fact } from './bundle';

const f = (o: Partial<Fact>) => ({ module: 'drill', topic: 'Commands', q: '', a: '', text: '', ...o }) as Fact;

test('uses the foot-by-foot set when the program has one', () => {
  const pool = [f({ id: 'usmc.drill.cmd-rule-right', group: 'drill-foot', a: 'Right foot', text: 'The general rule: x' }), f({ id: 'a', group: 'drill-foot', a: 'Right foot', text: 'Column Right, MARCH (while marching): Pivot right.' }), f({ id: 'b', a: 'Forward, MARCH' })];
  expect(calls(pool).map((c) => [c.cmd, c.ctx, c.prompt, c.foot])).toEqual([['Column Right, MARCH', 'while marching', 'Pivot right.', 'Right foot']]);
});

test('otherwise takes sourced answers that are commands, never unverified ones', () => {
  const pool = [f({ id: 'a', q: 'What starts the march?', a: 'Forward, MARCH' }), f({ id: 'b', a: 'DLIPS' }), f({ id: 'c', a: 'Mark Time, MARCH', confidence: 'verify' } as Partial<Fact>)];
  expect(calls(pool).map((c) => c.cmd)).toEqual(['Forward, MARCH']);
});

test('cadence takes step and tempo facts', () => {
  const pool = [f({ id: 'a', topic: 'Cadence' }), f({ id: 'b', topic: 'Steps and measures', group: 'drill-inches' }), f({ id: 'c', topic: 'Commands' })];
  expect(cadence(pool).map((x) => x.id)).toEqual(['a', 'b']);
});
