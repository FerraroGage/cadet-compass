import type { Fact, Module } from './bundle';
import { isCadet, rankOf, SERVICE_NAMES, type Service } from './rankArt';
import ribbonSpec from '../data/usmc-ribbons.json';

export const MODULES: { id: Module; name: string }[] = [
  { id: 'ranks', name: 'Ranks' }, { id: 'ribbons', name: 'Ribbons' }, { id: 'chain', name: 'Chain of Command' },
  { id: 'uniform', name: 'Uniform' }, { id: 'drill', name: 'Drill' }, { id: 'knowledge', name: 'Knowledge' },
  { id: 'regulations', name: 'Regulations' },
];

const STALE_DAYS = 30;
export const isStale = (f: Fact, today: string) => f.review_tier === 1 && (Date.parse(today) - Date.parse(f.verified_on)) / 864e5 > STALE_DAYS;
/** Unverified facts and stale office holders are shown with a warning but never quizzed. Rank order and pay grade
 *  facts feed the charts and the order game only: rank questions ask which rank an insignia belongs to. */
/** "What comes directly after X" questions (chain, precedence, rank order, creed lines) are left to the order games. */
export const sequenceQ = (q: string) => /\b(?:directly (?:after|before|below|above|junior|senior)|comes (?:after|before)|listed (?:directly )?(?:after|before))\b/i.test(q);
export const quizzable = (f: Fact, today: string) => f.confidence !== 'verify' && !!f.a && !isStale(f, today) && !/^(?:rank|paygrade)-[a-z]+-/.test(f.group ?? '') && !sequenceQ(f.q);

export function shuffle<T>(xs: T[], rnd = Math.random): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export interface Weights { version?: number; note?: string; modules: Partial<Record<Module, number>>; topics: Record<string, number> }
/** Hard facts and glossary terms are obscure: asked less often, and never in the placement test. */
export const obscure = (f: Fact) => f.difficulty === 3 || /glossary/i.test(f.topic);
const EASE: Record<number, number> = { 1: 1.3, 2: 1, 3: 0.3 };
/** Topic weight, else module weight scaled by how common the fact is. */
export const weightOf = (f: Fact, w: Weights) => w.topics[`${f.module}|${f.topic}`] ?? (w.modules[f.module] ?? 1) * (EASE[f.difficulty ?? 2] ?? 1) * (/glossary/i.test(f.topic) ? 0.5 : 1);

/** Weighted sampling without replacement. Weight 0 is never picked; if every weight is 0, all are equal. */
export function pickWeighted(facts: Fact[], n: number, w: Weights, rnd = Math.random): Fact[] {
  let left = facts.map((f) => ({ f, w: Math.max(0, weightOf(f, w)) }));
  if (!left.some((x) => x.w > 0)) left = left.map((x) => ({ ...x, w: 1 }));
  left = left.filter((x) => x.w > 0);
  const out: Fact[] = [];
  while (out.length < n && left.length) {
    let r = rnd() * left.reduce((s, x) => s + x.w, 0), i = 0;
    while (i < left.length - 1 && r >= left[i].w) r -= left[i++].w;
    out.push(left[i].f);
    left.splice(i, 1);
  }
  return out;
}

/** A picture to name in place of the question text. */
export interface Pic { ask: string; ribbon?: string; rank?: string; service?: Service }
export interface Question { factId: string; choices: string[]; correct: number; pic?: Pic }

const who = (s: Service) => (isCadet(s) ? 'cadet rank' : `${SERVICE_NAMES[s]} rank`);
/** Ribbon questions always show the ribbon; insignia questions show the insignia half the time and describe it otherwise. */
export function pictureFor(f: Fact, rnd = Math.random): Pic | undefined {
  if (f.module === 'ribbons' && f.group === 'ribbon' && f.a in ribbonSpec.ribbons) return { ask: 'Which ribbon is this?', ribbon: f.a };
  const s = f.group?.match(/^ins-([a-z]+)-/)?.[1] as Service | undefined;
  if (s && rankOf(s, f.a)?.[0] && rnd() < 0.5) return { ask: `Which ${who(s)} is this?`, rank: f.a, service: s };
}

/** Wrong choices come from the fact's own list, or from other answers in its group (the things cadets really mix up). */
export function buildQuestion(fact: Fact, all: Fact[], rnd = Math.random): Question | null {
  const pool = fact.distractors ?? [...new Set(all.filter((f) => f.group && f.group === fact.group && f.a && f.a !== fact.a).map((f) => f.a))];
  const wrong = shuffle(pool, rnd).slice(0, 3);
  if (wrong.length < 2) return null;
  const choices = shuffle([fact.a, ...wrong], rnd);
  return { factId: fact.id, choices, correct: choices.indexOf(fact.a), pic: pictureFor(fact, rnd) };
}

// ---- Placement test -------------------------------------------------------

export interface Answer { factId: string; module: Module; correct: boolean; sure: boolean }
export interface Placement { answers: Answer[]; level: 1 | 2 | 3; length: number; done: boolean; finishedOn?: string; start?: number }
export const PLACEMENT_LENGTH = 40;

/** `start` picks the module the test opens on, so tests do not all begin the same way. */
export const newPlacement = (available: number, length = PLACEMENT_LENGTH, level: 1 | 2 | 3 = 2, rnd = Math.random): Placement =>
  ({ answers: [], level, length: Math.min(length, available), done: false, start: Math.floor(rnd() * MODULES.length) });

/** Adaptive pick: rotate through modules, and take the unused fact whose difficulty is closest to the current level. */
export function nextFact(p: Placement, facts: Fact[], rnd = Math.random): Fact | null {
  if (p.answers.length >= p.length) return null;
  const used = new Set(p.answers.map((a) => a.factId));
  const left = facts.filter((f) => !used.has(f.id));
  for (let i = 0; i < MODULES.length; i++) {
    const m = MODULES[(p.answers.length + (p.start ?? 0) + i) % MODULES.length].id;
    const inModule = shuffle(left.filter((f) => f.module === m), rnd);
    if (inModule.length) return inModule.sort((a, b) => Math.abs((a.difficulty ?? 2) - p.level) - Math.abs((b.difficulty ?? 2) - p.level))[0];
  }
  return null;
}

export function record(p: Placement, a: Answer, today: string): Placement {
  const answers = [...p.answers, a];
  const level = Math.min(2, Math.max(1, p.level + (a.correct ? 1 : -1))) as 1 | 2 | 3; // tops out at standard: placement asks what a cadet should know
  const done = answers.length >= p.length;
  return { ...p, answers, level, done, ...(done && { finishedOn: today }) };
}

export type Status = 'Not started' | 'Learning' | 'Solid' | 'Mastered';
export interface ModuleResult { module: Module; name: string; asked: number; correct: number; guessed: number; score: number; status: Status }

/** A correct answer marked "guess" counts half, so a lucky guess is not mastery. */
export function summarize(answers: Answer[]): ModuleResult[] {
  return MODULES.map(({ id, name }) => {
    const mine = answers.filter((a) => a.module === id);
    const correct = mine.filter((a) => a.correct).length;
    const guessed = mine.filter((a) => a.correct && !a.sure).length;
    const score = mine.length ? (correct - guessed / 2) / mine.length : 0;
    const status: Status = !mine.length ? 'Not started' : score >= 0.85 ? 'Mastered' : score >= 0.5 ? 'Solid' : 'Learning';
    return { module: id, name, asked: mine.length, correct, guessed, score, status };
  });
}

/** Facts to train: everything missed or guessed. */
export const gaps = (answers: Answer[]) => answers.filter((a) => !a.correct || !a.sure).map((a) => a.factId);

// Which modules matter most for each goal; used to rank the gap list and new cards.
export const GOALS: { id: string; name: string; modules: Module[] }[] = [
  { id: 'promotion', name: 'Next promotion', modules: ['ranks', 'knowledge', 'regulations'] },
  { id: 'board', name: 'Promotion board', modules: ['knowledge', 'chain', 'ranks'] },
  { id: 'inspection', name: 'Uniform inspection', modules: ['uniform', 'ribbons', 'chain'] },
  { id: 'drill', name: 'Drill team', modules: ['drill'] },
  { id: 'colorguard', name: 'Color guard', modules: ['drill', 'knowledge'] },
  { id: 'bowl', name: 'Academic bowl', modules: ['knowledge', 'regulations'] },
  { id: 'ribbons', name: 'Ribbons and awards', modules: ['ribbons'] },
  { id: 'service', name: 'ROTC or enlistment', modules: ['knowledge', 'ranks'] },
  { id: 'learning', name: 'Just learning', modules: [] },
];

/** Module order for study: goal modules first, then weakest placement score first. */
export function modulePriority(goalIds: string[], results: ModuleResult[] | null): Module[] {
  const wanted = new Set(GOALS.filter((g) => goalIds.includes(g.id)).flatMap((g) => g.modules));
  const score = (m: Module) => results?.find((r) => r.module === m)?.score ?? 0;
  return MODULES.map((m) => m.id).sort((a, b) => Number(wanted.has(b)) - Number(wanted.has(a)) || score(a) - score(b));
}
