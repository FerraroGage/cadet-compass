import { describe, expect, test } from 'vitest';
import { badgeOf, badgeText } from './levelBadge';

describe('level badges', () => {
  test('a tier climbs from plain to 3 up 4 down', () => {
    expect([1, 2, 3, 4, 5, 8].map((l) => [badgeOf(l).chevrons, badgeOf(l).rockers])).toEqual([[0, 0], [1, 0], [2, 0], [3, 0], [3, 1], [3, 4]]);
    expect(badgeOf(8).metal).toBe('');
  });
  test('then starts again in bronze, silver and gold, and stays at the top', () => {
    expect([9, 10, 17, 25].map((l) => [badgeOf(l).metal, badgeOf(l).chevrons])).toEqual([['Bronze', 0], ['Bronze', 1], ['Silver', 0], ['Gold', 0]]);
    expect(badgeOf(32)).toMatchObject({ metal: 'Gold', chevrons: 3, rockers: 4 });
    expect(badgeOf(500)).toMatchObject({ metal: 'Gold', chevrons: 3, rockers: 4 });
    expect(badgeText(13)).toBe('Bronze, 3 up 1 down');
    expect(badgeText(2)).toBe('1 chevron');
  });
});
