import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { splitCommand } from './drill';
import type { Fact } from './bundle';

const drill: Fact[] = JSON.parse(readFileSync('content/usmc/drill.json', 'utf8'));

describe('drill commands', () => {
  it('splits command, context and action', () => {
    expect(splitCommand('Squad, HALT (in a right oblique): Take one more step.')).toEqual({ cmd: 'Squad, HALT', ctx: 'in a right oblique', what: 'Take one more step.' });
    expect(splitCommand('Change Step, MARCH: Take one more step.')).toEqual({ cmd: 'Change Step, MARCH', ctx: '', what: 'Take one more step.' });
  });
  it('every command fact names its command in the question and parses', () => {
    for (const f of drill.filter((x) => x.group === 'drill-foot' && x.id !== 'usmc.drill.cmd-rule-right')) {
      const { cmd, what } = splitCommand(f.text);
      expect(f.q, f.id).toContain(`"${cmd}"`);
      expect(what.length, f.id).toBeGreaterThan(10);
    }
  });
});
