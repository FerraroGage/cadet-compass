import { test, expect } from 'vitest';
import { gigLine, radioPoints } from './field';
import type { Fact } from './bundle';

const f = (id: string, a: string, extra: Partial<Fact> = {}) => ({ id, a, q: `Q ${id}?`, text: `The answer is ${a} today.`, distractors: ['Wrong ' + id], module: 'knowledge', topic: 'T', branch: ['army'], ...extra }) as Fact;

test('radio points fall as more words are heard', () => {
  expect(radioPoints(0, 10)).toBe(1000);
  expect(radioPoints(10, 10)).toBe(200);
  expect(radioPoints(5, 10)).toBe(600);
});

test('gig line swaps exactly one answer', () => {
  const r = gigLine(['a', 'b', 'c', 'd', 'e'].map((x) => f(x, 'Ans ' + x)))!;
  expect(r.lines).toHaveLength(5);
  expect(r.lines[r.gig]).toContain(r.wrong);
  expect(r.lines[r.gig]).not.toContain(r.fact.a);
  r.lines.forEach((l, i) => i !== r.gig && expect(l).toMatch(/^The answer is Ans [a-e] today\.$/));
  expect(gigLine([f('a', 'x')])).toBeNull();
});
