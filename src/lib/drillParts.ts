import type { Fact } from './bundle';
import { splitCommand } from './drill';

export interface Call { fact: Fact; cmd: string; ctx: string; prompt: string; foot: string }

const RULE = 'usmc.drill.cmd-rule-right';
const sourced = (f: Fact) => f.module === 'drill' && f.confidence !== 'verify';

/** Commands a cadet can practise giving. The Marine Corps foot-by-foot set where it exists; otherwise
 *  any sourced drill fact whose answer is itself a command, such as "Forward, MARCH". */
export function calls(pool: Fact[]): Call[] {
  const foot = pool.filter((f) => sourced(f) && f.group === 'drill-foot' && f.id !== RULE);
  if (foot.length) return foot.map((f) => { const c = splitCommand(f.text); return { fact: f, cmd: c.cmd, ctx: c.ctx, prompt: c.what, foot: f.a }; });
  return pool.filter((f) => sourced(f) && /, [A-Z]{3,}/.test(f.a)).map((f) => ({ fact: f, cmd: f.a, ctx: '', prompt: f.q, foot: '' }));
}

/** Step lengths and cadences: the numbers a cadet marches by. */
export const cadence = (pool: Fact[]) =>
  pool.filter((f) => sourced(f) && (['drill-tempo', 'drill-inches'].includes(f.group ?? '') || /^(cadence|cadence and steps|steps|steps and measures|marching)$/i.test(f.topic)));
