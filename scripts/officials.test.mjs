import { describe, it, expect } from 'vitest';
import { loadOffices, askable, parseAnswer, compare, citedPages } from './officials.mjs';

describe('weekly office-holder check', () => {
  it('reads named office holders from every program, not only one', () => {
    const offices = loadOffices();
    expect(offices.length).toBeGreaterThan(0);
    expect(offices.every((f) => f.review_tier === 1 && f.file.endsWith('/chain.json'))).toBe(true);
  });
  it('skips offices that differ by unit or have no stored answer', () => {
    expect(askable({ q: 'Who is your Region Director?', a: 'x' })).toBe(false);
    expect(askable({ q: 'Who is the Commandant of the Marine Corps?', a: '' })).toBe(false);
    expect(askable({ q: 'Who is the Commandant of the Marine Corps?', a: 'General Eric M. Smith' })).toBe(true);
  });
  it('finds the JSON in a search-grounded answer, even inside a code fence', () => {
    expect(parseAnswer('Here you go:\n```json\n{"holder": "General Eric M. Smith", "status": "confirmed", "note": "a } in text"}\n```')).toEqual({ holder: 'General Eric M. Smith', status: 'confirmed', note: 'a } in text' });
    expect(() => parseAnswer('no data')).toThrow(/no JSON/);
    expect(() => parseAnswer('{"holder": "x"')).toThrow(/unfinished/);
  });
  it('flags a new name, and acting versus confirmed', () => {
    expect(compare('General Eric M. Smith', { holder: 'Gen. Eric Smith', status: 'confirmed' }).same).toBe(true);
    expect(compare('General Eric M. Smith', { holder: 'General Jane Doe', status: 'confirmed' })).toMatchObject({ same: false, sameName: false });
    expect(compare('The Honorable Hung Cao, Acting Secretary', { holder: 'Hung Cao', status: 'confirmed' })).toMatchObject({ same: false, sameName: true, sameStatus: false });
    expect(compare('The Honorable Hung Cao, Acting Secretary', { holder: 'Hung Cao', status: 'acting' }).same).toBe(true);
    expect(compare('Sergeant Major Carlos A. Ruiz', { holder: 'Carlos A. Ruiz Jr.', status: 'confirmed' }).same).toBe(true);
    expect(compare('Someone', { holder: '', status: 'confirmed' }).same).toBe(false);
  });
  it('lists the pages Google Search cited', () => {
    const cand = { groundingMetadata: { groundingChunks: [{ web: { uri: 'https://www.marines.mil/Leaders/', title: 'marines.mil' } }, { retrievedContext: {} }] } };
    expect(citedPages(cand)).toEqual(['marines.mil (https://www.marines.mil/Leaders/)']);
    expect(citedPages(undefined)).toEqual([]);
  });
});
