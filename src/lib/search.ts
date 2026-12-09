import type { Fact } from './bundle';

const norm = (s = '') => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ');

/** Facts whose answer, question, text or topic holds every word typed. Name matches rank first. */
export function search(query: string, pool: Fact[], limit = 40): Fact[] {
  const words = norm(query).split(' ').filter(Boolean);
  if (!words.length) return [];
  const score = (f: Fact) => {
    const a = norm(f.a), all = [a, norm(f.q), norm(f.text), norm(f.topic)].join(' ');
    if (!words.every((w) => all.includes(w))) return 0;
    return a === words.join(' ') ? 3 : words.every((w) => a.includes(w)) ? 2 : 1;
  };
  return pool.map((f) => [f, score(f)] as const).filter(([, s]) => s).sort((x, y) => y[1] - x[1]).slice(0, limit).map(([f]) => f);
}
