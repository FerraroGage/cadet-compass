<script lang="ts">
  // Inspection: an inspection of five statements. Four are right; one has a wrong detail. Find the gig.
  import { replay } from '../lib/replay';
  import { term } from '../lib/terms';
  import { app, facts, save, grade, tick, award, today } from '../lib/store.svelte';
  import { quizzable } from '../lib/quiz';
  import { gigLine, giggable } from '../lib/field';

  const ROUNDS = 6;
  const t = today();
  // Each round uses statements no earlier round used.
  let left = facts().filter((f) => quizzable(f, t) && giggable(f));
  const rounds: NonNullable<ReturnType<typeof gigLine>>[] = [];
  const size = left.length >= 15 ? 5 : 4; // a small program still gets three rounds
  for (let i = 0; i < ROUNDS; i++) {
    const r = gigLine(left, Math.random, size);
    if (!r) break;
    rounds.push(r);
    left = left.filter((f) => !r.lines.includes(f.text) && f.id !== r.fact.id);
  }

  let n = $state(0);
  let picked = $state(-1);
  let right = $state(0);
  let done = $state(false);
  let best = $state(0);
  let earned = $state(0);
  const cur = $derived(rounds[n]);

  async function pick(i: number) {
    if (picked >= 0) return;
    picked = i;
    if (i === cur.gig) right++;
    else await grade(cur.fact.id, 0);
    await tick();
  }
  async function next() {
    if (n + 1 < rounds.length) { n++; picked = -1; return; }
    done = true;
    best = app.scores.gig ?? 0;
    if (right > best) await save('scores', { ...app.scores, gig: right });
    earned = await award('quiz', { score: right / rounds.length });
  }
</script>

<div class="game">
  {#if rounds.length < 3}
    <h1>Inspection</h1>
    <p class="notice">There are not enough statements for your branch yet.</p>
  {:else if done}
    <div class="final">
      <p class="label">Inspection</p>
      <b class="big">{right} / {rounds.length}</b>
      <p>{right === rounds.length ? 'Every wrong detail found.' : `${rounds.length - right} got past you.`}{best && right <= best ? ` Your best is ${best}.` : ''}</p>
      {#if earned}<p class="xpline">+{earned} XP</p>{/if}
      <div class="row">
        <button class="btn primary" onclick={replay}>Play again</button>
        <a class="btn" href="#/train">Back to Play</a>
      </div>
    </div>
  {:else}
    <div class="hud"><span class="label">Inspection {n + 1} / {rounds.length}</span><span class="num">{right} found</span></div>
    <h1 class="ask" id="gq">One of these is wrong. Find it.</h1>
    <ol class="giglist" aria-labelledby="gq">
      {#each cur.lines as line, i}
        <li>
          <button class="gigrow" disabled={picked >= 0} class:hit={picked >= 0 && i === cur.gig} class:miss={picked === i && i !== cur.gig} onclick={() => pick(i)}>
            <span class="gnum" aria-hidden="true">{i + 1}</span>
            <span>{term(line)}{#if picked >= 0 && i === cur.gig}<small>Correct: {term(cur.fact.text)}</small>{/if}</span>
          </button>
        </li>
      {/each}
    </ol>
    {#if picked >= 0}
      <div class="verdictbar {picked === cur.gig ? 'good' : 'bad'}" role="status">
        <strong>{picked === cur.gig ? 'Found it' : 'Missed it'}</strong>
        <span>It said “{term(cur.wrong)}”, not “{term(cur.fact.a)}”.</span>
        <button class="btn gold" onclick={next}>{n + 1 < rounds.length ? 'Next' : 'See score'}</button>
      </div>
    {/if}
  {/if}
</div>

<style>
  .giglist { display: grid; gap: var(--u); margin: 0 0 120px; padding: 0; list-style: none; }
  .gigrow { display: flex; gap: calc(var(--u) * 1.5); width: 100%; min-height: 56px; padding: calc(var(--u) * 1.5); border: 2px solid var(--line); border-radius: 14px; background: var(--card, var(--bg)); color: var(--ink); font: 500 1rem/1.4 var(--body); text-align: left; cursor: pointer; }
  .gigrow:disabled { cursor: default; }
  .gigrow small { display: block; margin-top: 4px; font-weight: 600; color: var(--good); }
  .gnum { flex: none; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 8px; background: var(--fill); color: var(--ink); font-weight: 700; }
  .gigrow.hit { border-color: var(--good); }
  .gigrow.miss { border-color: var(--red); animation: shake 0.4s; }
</style>
