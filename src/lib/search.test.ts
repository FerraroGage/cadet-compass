import { test, expect } from 'vitest';
import { search } from './search';
import type { Fact } from './bundle';

const f = (id: string, a: string, text: string, topic = 'T') => ({ id, a, q: '', text, topic, module: 'ranks' }) as unknown as Fact;
const pool = [f('1', 'Navy Cross', 'Second highest award for valor.'), f('2', 'Sergeant', 'Three chevrons, one rocker... no: three chevrons.'), f('3', 'Staff Sergeant', 'Three chevrons and one rocker.')];

test('finds by any word, names first, ignoring case and marks', () => {
  expect(search('sergeant', pool).map((x) => x.id)).toEqual(['2', '3']);
  expect(search('ROCKER', pool).map((x) => x.id)).toEqual(['2', '3']);
  expect(search('cross valor', pool).map((x) => x.id)).toEqual(['1']);
  expect(search('  ', pool)).toEqual([]);
});
