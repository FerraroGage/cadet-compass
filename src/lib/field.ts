// Field Games: rounds built from any branch's facts, so every branch gets them with no extra content.
import type { Fact } from './bundle';
import { shuffle } from './quiz';

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Radio Check: points for buzzing in early. Full marks before any word is heard, 200 for a right answer at the end. */
export const radioPoints = (heard: number, total: number) => 200 + Math.round(800 * (1 - Math.min(heard, total) / total));

/** Facts whose statement contains the answer, so a wrong answer can be swapped in. */
export const giggable = (f: Fact) => !!f.text && !!f.distractors?.length && f.text.toLowerCase().includes(f.a.toLowerCase());

/** Inspection: `size` statements (five, or four for a small program), one with its answer swapped for a wrong one. */
export function gigLine(pool: Fact[], rnd = Math.random, size = 5) {
  const picks = shuffle(pool.filter(giggable), rnd).slice(0, size);
  if (picks.length < 4) return null;
  const gig = Math.floor(rnd() * picks.length);
  const f = picks[gig];
  const wrong = shuffle(f.distractors!.filter((d) => d.toLowerCase() !== f.a.toLowerCase()), rnd)[0] ?? f.distractors![0];
  const lines = picks.map((p, i) => (i === gig ? p.text.replace(new RegExp(esc(f.a), 'i'), wrong) : p.text));
  return { lines, gig, fact: f, wrong };
}
