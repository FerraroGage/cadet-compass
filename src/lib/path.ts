// The study path: what a cadet should learn next, in the same order for every program.
// Cadet ranks first, then the program's own service, then its sister service, then everything else.
// Questions are capped at the cadet's year: easier ones are fine, harder ones are not.
import type { Fact, Module } from './bundle';
import type { Card } from './srs';
import { MODULES } from './quiz';

/** The service each program belongs to, then the one it serves beside (Marines and Navy, Air and Space Force). */
export const SERVICES: Record<string, string[]> = {
  usmc: ['usmc', 'navy'], navy: ['navy', 'usmc'], army: ['army'], usaf: ['usaf', 'ussf'], ussf: ['ussf', 'usaf'], uscg: ['uscg'],
};
const SERVICE_NAME: Record<string, string> = { usmc: 'Marine Corps', navy: 'Navy', army: 'Army', usaf: 'Air Force', ussf: 'Space Force', uscg: 'Coast Guard' };

export interface Cap { min: 1 | 2 | 3; max: 1 | 2 | 3 }
/** Difficulty 1 is basic, 2 is what every cadet should know, 3 is hard. New cadets and year one get basic and standard,
 *  basics first; year two starts at standard; years three and four add the hard items. Nothing harder than the year. */
export function capOf(p: { level?: string; experience?: number }): Cap {
  const m = (p.level ?? '').match(/(?:-(IV|III|II|I)|(\d))$/);
  const year = m ? (m[2] ? +m[2] : ['I', 'II', 'III', 'IV'].indexOf(m[1]) + 1) : p.level === 'New cadet' ? 0 : p.experience || 1; // no year given: go by what they said they know
  return year >= 3 ? { min: 2, max: 3 } : year === 2 ? { min: 2, max: 2 } : { min: 1, max: 2 };
}
export const fits = (f: Fact, c: Cap) => (f.difficulty ?? 2) <= c.max;

const cadetGroup = (g = '') => /^ins-(?:cadet|[a-z]*jrotc)-/.test(g);
const serviceGroup = (g = '', s: string) => g.startsWith(`ins-${s}-`);

export interface Step { key: string; name: string; facts: Fact[]; learned: number; href: string }
/** A fact counts as learned once it has been answered right at least once. */
const learned = (f: Fact, progress: Record<string, Card>) => (progress[f.id]?.reps ?? 0) > 0;

export function studyPath(branch: string, pool: Fact[], cap: Cap, progress: Record<string, Card>, order: Module[] = MODULES.map((m) => m.id)): Step[] {
  const ok = pool.filter((f) => fits(f, cap));
  // Within each step, items at the cadet's starting level come before the easier ones.
  const sort = (fs: Fact[]) => [...fs].sort((a, b) => Number((b.difficulty ?? 2) >= cap.min) - Number((a.difficulty ?? 2) >= cap.min) || (a.difficulty ?? 2) - (b.difficulty ?? 2));
  const q = `max=${cap.max}`;
  const steps: Omit<Step, 'learned'>[] = [
    { key: 'cadet', name: 'Cadet ranks', facts: ok.filter((f) => cadetGroup(f.group)), href: `#/cards?set=cadet&${q}` },
    ...(SERVICES[branch] ?? []).map((s) => ({ key: s, name: `${SERVICE_NAME[s]} ranks`, facts: ok.filter((f) => serviceGroup(f.group, s)), href: `#/cards?set=${s}&${q}` })),
    ...order.map((m) => ({ key: m, name: MODULES.find((x) => x.id === m)!.name, facts: ok.filter((f) => f.module === m && !f.group?.startsWith('ins-') && !cadetGroup(f.group)), href: `#/cards/${m}?${q}` })),
  ];
  return steps.filter((s) => s.facts.length).map((s) => ({ ...s, facts: sort(s.facts), learned: s.facts.filter((f) => learned(f, progress)).length }));
}

/** The first step not yet mostly learned. Null once the whole path is done. */
export const nextStep = (steps: Step[]) => steps.find((s) => s.learned < Math.ceil(s.facts.length * 0.8)) ?? null;

/** The facts a step link stands for, so Cards can study exactly that set. */
export function stepFacts(set: string, pool: Fact[]) {
  return set === 'cadet' ? pool.filter((f) => cadetGroup(f.group)) : pool.filter((f) => serviceGroup(f.group, set));
}
