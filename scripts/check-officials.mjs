// Weekly office-holder check. Run by .github/workflows/weekly-officials.yml.
//
// It asks only public questions ("who holds this office") and never sends user data: this script has no
// access to any, because the app keeps everything on the cadet's device.
//
// It never edits content. It writes officials-report.md; the workflow opens an issue from that report,
// and a person decides what to change, signs a new bundle and opens the pull request.
//
// Every program's content/<program>/chain.json is read, so new office holders are checked once they are added.
// The Gemini call uses Google Search grounding, so answers come from the live web with the pages it read.
// It is behind a feature flag:
//   GEMINI_ENABLED=true   turn the call on (repository variable)
//   GEMINI_API_KEY        GitHub Actions secret; never commit it
//   GEMINI_MODEL          model name (repository variable); no default on purpose, check Google's current list
import { writeFileSync } from 'node:fs';
import { loadOffices, askable, parseAnswer, compare, citedPages } from './officials.mjs';

const today = new Date().toISOString().slice(0, 10);
const offices = loadOffices();
const lines = [`# Office holder check, ${today}`, ''];
const skipped = offices.filter((f) => !askable(f));
const asked = offices.filter(askable);

if (process.env.GEMINI_ENABLED !== 'true') {
  lines.push('Gemini check is switched off (GEMINI_ENABLED is not "true"). Listing stored values only.', '');
  for (const f of offices) lines.push(`- ${f.file}: ${f.q} Stored: ${f.a || 'NOT VERIFIED'} (verified ${f.verified_on}, ${f.source.url})`);
  writeFileSync('officials-report.md', lines.join('\n') + '\n');
  console.log(lines.join('\n'));
  process.exit(0);
}

const { GEMINI_API_KEY: key, GEMINI_MODEL: model } = process.env;
if (!key || !model) throw new Error('GEMINI_ENABLED is true but GEMINI_API_KEY or GEMINI_MODEL is missing.');

let changed = 0, failed = 0;
for (const f of asked) {
  const prompt = `Search the web, then answer with one JSON object only: {"holder": string, "status": "confirmed" | "acting", "since": "YYYY-MM-DD" or null, "source_url": string}. Question about a United States public office, as of ${today}: ${f.q} Prefer the official page ${f.source.url}.`;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], tools: [{ google_search: {} }] }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const cand = (await res.json()).candidates?.[0];
    const text = (cand?.content?.parts ?? []).map((p) => p.text ?? '').join('');
    // The model's answer is untrusted text: it goes into a report for a person to read, never into the content files.
    const answer = parseAnswer(text);
    const { same, sameName } = compare(f.a, answer);
    if (!same) changed++;
    const pages = citedPages(cand);
    lines.push(`- ${same ? 'same' : sameName ? '**CHECK STATUS**' : '**CHECK**'}: ${f.q} (${f.file}) Stored: ${f.a}. Reported: ${String(answer.holder).slice(0, 80)} (${String(answer.status).slice(0, 12)}, since ${String(answer.since).slice(0, 10)}). Evidence: ${String(answer.source_url).slice(0, 200)}${pages.length ? `. Pages searched: ${pages.join('; ')}` : '. No search pages were cited, so treat this answer with extra care'}`);
  } catch (e) {
    failed++;
    lines.push(`- FAILED: ${f.q} (${f.file}) ${e.message}`);
  }
}
if (skipped.length) lines.push('', 'Not asked (no stored answer, or the answer differs by unit):', ...skipped.map((f) => `- ${f.file}: ${f.q}`));
lines.push('', `${changed} to check, ${failed} failed, ${asked.length} offices asked across ${new Set(asked.map((f) => f.file)).size} program(s).`);
writeFileSync('officials-report.md', lines.join('\n') + '\n');
console.log(lines.join('\n'));
// Exit codes for the workflow: 0 nothing to do, 10 a person should review, 20 the check itself failed.
process.exit(failed ? 20 : changed ? 10 : 0);
