import { test, expect } from 'vitest';
import { splitCall } from './speak';

test('splits a command into preparatory and execution parts', () => {
  expect(splitCall('Forward, MARCH')).toEqual({ prep: 'Forward', exec: 'MARCH' });
  expect(splitCall('Column Right, MARCH')).toEqual({ prep: 'Column Right', exec: 'MARCH' });
  expect(splitCall('Squad (Platoon), HALT')).toEqual({ prep: 'Squad (Platoon)', exec: 'HALT' });
  expect(splitCall('Eyes, RIGHT')).toEqual({ prep: 'Eyes', exec: 'RIGHT' });
  expect(splitCall('FALL IN')).toEqual({ prep: '', exec: 'FALL IN' });
  expect(splitCall('As you were')).toEqual({ prep: '', exec: 'As you were' });
});
