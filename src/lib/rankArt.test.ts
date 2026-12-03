import { test, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { RANKS, rankOf, STUDY, type Service } from './rankArt';
import { CADET_RANKS } from './cadetRanks';
import { quizzable } from './quiz';
import type { Fact } from './bundle';
import usmc from '../../content/usmc/ranks.json';
import army from '../../content/army/ranks.json';
import navy from '../../content/navy/ranks.json';
import usaf from '../../content/usaf/ranks.json';
import uscg from '../../content/uscg/ranks.json';

const facts = [...usmc, ...army, ...navy, ...usaf, ...uscg] as Fact[];

test('every rank taught has an entry, and every picture exists', () => {
  for (const r of CADET_RANKS) expect(rankOf('cadet', r), r).toBeDefined();
  for (const f of facts) {
    const m = f.group?.match(/^rank-(usmc|navy)-/);
    if (m && f.order) expect(rankOf(m[1] as Service, f.a), f.a).toBeDefined();
  }
  for (const s of Object.values(RANKS)) for (const k of Object.values(s)) for (const [art] of Object.values(k)) if (art) expect(existsSync(`public/img/ranks/${art}.png`), art).toBe(true);
});

test('pay grades match the content', () => {
  for (const f of facts) {
    const m = f.group?.match(/^paygrade-(usmc|navy)-/);
    const name = m && f.q.match(/(?:a|an) (.+)\?$/)?.[1];
    if (name) expect(rankOf(m[1] as Service, name)?.[2], name).toBe(f.a);
  }
});

test('rank questions ask about insignia, never order or pay grade, and every pictured rank has one', () => {
  const asked = facts.filter((f) => quizzable(f, '2026-12-02'));
  expect(asked.some((f) => /^(rank|paygrade)-[a-z]+-/.test(f.group ?? ''))).toBe(false);
  for (const [s, k] of Object.entries(RANKS)) for (const ranks of Object.values(k)) for (const [name, [art]] of Object.entries(ranks))
    if (art) expect(facts.some((f) => f.group?.startsWith(`ins-${s}-`) && f.a === name), `${s} ${name}`).toBe(true);
});

test('every insignia question names a rank in its chart, for a branch that studies that chart', () => {
  for (const f of facts) {
    const s = f.group?.match(/^ins-([a-z]+)-/)?.[1] as Service | undefined;
    if (!s) continue;
    expect(rankOf(s, f.a), `${f.id}`).toBeDefined();
    expect(f.branch.some((b) => STUDY[b].cadet === s || STUDY[b].services.includes(s)), f.id).toBe(true);
  }
});

test('app levels map onto cadet ranks, junior first, and stop at the top', async () => {
  const { levelRank } = await import('./rankArt');
  expect(levelRank('usmc', 1).name).toBe('Cadet Private');
  expect(levelRank('usmc', 2).name).toBe('Cadet Private First Class');
  expect(levelRank('usmc', 999).name).toBe('Cadet Colonel');
  expect(levelRank('army', 1)).toEqual({ name: 'Cadet Basic', service: 'ajrotc' });
  expect(levelRank('', 1).service).toBe('cadet');
});
