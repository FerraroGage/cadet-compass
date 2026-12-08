// Helpers for the weekly office-holder check (scripts/check-officials.mjs). Kept apart so they can be tested
// without a network or an API key.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

/** Every tier-1 (named office holder) fact in every program's chain.json, so a new program is checked as soon as it has one. */
export function loadOffices(root = 'content') {
  return readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && existsSync(join(root, d.name, 'chain.json')))
    .flatMap((d) => JSON.parse(readFileSync(join(root, d.name, 'chain.json'), 'utf8')).map((f) => ({ ...f, file: `${d.name}/chain.json` })))
    .filter((f) => f.review_tier === 1);
}

/** Facts that can be asked about: an office that is the same for every cadet and already has a stored answer. */
export const askable = (f) => !!f.a && !/\byour\b/i.test(f.q);

/** The first {...} object in a model's text. Search-grounded answers can't use JSON mode, so the JSON may sit inside prose or a code fence. */
export function parseAnswer(text) {
  const s = String(text ?? '');
  const start = s.indexOf('{');
  if (start < 0) throw new Error('no JSON object in the answer');
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return JSON.parse(s.slice(start, i + 1));
  }
  throw new Error('unfinished JSON object in the answer');
}

const surname = (s) => String(s ?? '').replace(/,.*$/, '').replace(/\b(jr|sr|ii|iii|iv)\.?$/i, '').trim().split(/\s+/).pop()?.toLowerCase() ?? '';

/**
 * Compares the stored answer with what the search reported. A different surname, or acting where the app says
 * confirmed (or the other way round), needs a person to look.
 */
export function compare(stored, answer) {
  const name = surname(answer?.holder);
  const sameName = !!name && String(stored ?? '').toLowerCase().includes(name);
  const storedActing = /\bacting\b/i.test(String(stored ?? ''));
  const status = String(answer?.status ?? '').toLowerCase();
  const sameStatus = status !== 'acting' && status !== 'confirmed' ? true : (status === 'acting') === storedActing;
  return { same: sameName && sameStatus, sameName, sameStatus };
}

/** The web pages Google Search grounding cited, as "title (url)" lines. */
export function citedPages(candidate, max = 3) {
  return (candidate?.groundingMetadata?.groundingChunks ?? [])
    .map((c) => c.web).filter((w) => w?.uri)
    .slice(0, max).map((w) => `${String(w.title ?? 'page').slice(0, 80)} (${String(w.uri).slice(0, 200)})`);
}
