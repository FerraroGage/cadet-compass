<script lang="ts">
  // Radio Check: the question comes in one word at a time through static. Buzz in as soon as you know it;
  // the earlier you buzz, the more a right answer scores. Once you buzz, the rest of the question stays in the static.
  import { replay } from '../lib/replay';
  import { term } from '../lib/terms';
  import { app, facts, effectiveWeights, save, grade, tick, award, today } from '../lib/store.svelte';
  import { quizzable, buildQuestion, pickWeighted, type Question } from '../lib/quiz';
  import { radioPoints } from '../lib/field';
  import type { Fact } from '../lib/bundle';

  const ROUNDS = 8, WORD_MS = 420;
  const t = today();
  const all = facts();
  const pool = all.filter((f) => quizzable(f, t) && f.q.split(' ').length >= 6);
  const set: { fact: Fact; q: Question; words: string[] }[] = pickWeighted(pool, pool.length, effectiveWeights())
    .map((fact) => ({ fact, q: buildQuestion(fact, all)!, words: fact.q.split(' ') })).filter((x) => x.q).slice(0, ROUNDS);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let n = $state(0);
  let heard = $state(0);
  let phase = $state<'listen' | 'pick' | 'shown' | 'done'>('listen');
  let picked = $state(-1);
  let gained = $state(0);
  let score = $state(0);
  let right = $state(0);
  let best = $state(0);
  let earned = $state(0);
  const cur = $derived(set[n]);

  $effect(() => {
    if (phase !== 'listen') return;
    const id = setInterval(() => { if (++heard >= cur.words.length) buzz(); }, reduced ? WORD_MS * 1.5 : WORD_MS);
    return () => clearInterval(id);
  });
  function buzz() { if (phase === 'listen') phase = 'pick'; }
  function onkey(e: KeyboardEvent) { if (e.code === 'Space' && phase === 'listen') { e.preventDefault(); buzz(); } }

  async function answer(i: number) {
    if (phase !== 'pick') return;
    picked = i;
    phase = 'shown';
    const ok = i === cur.q.correct;
    gained = ok ? radioPoints(heard, cur.words.length) : 0;
    score += gained;
    if (ok) right++;
    else await grade(cur.fact.id, 0);
    await tick();
  }
  async function next() {
    if (n + 1 < set.length) { n++; heard = 0; picked = -1; phase = 'listen'; return; }
    phase = 'done';
    best = app.scores.radio ?? 0;
    if (score > best) await save('scores', { ...app.scores, radio: score });
    earned = await award('quiz', { score: right / set.length });
  }
  const COLORS = ['#16324f', '#c0392b', '#1f7a4d', '#7a5d00'];
</script>

<svelte:window onkeydown={onkey} />

<div class="game">
  {#if set.length < 4}
    <h1>Radio Check</h1>
    <p class="notice">There are not enough questions for your branch yet.</p>
  {:else if phase === 'done'}
    <div class="final">
      <p class="label">Radio Check</p>
      <b class="big">{score.toLocaleString()}</b>
      <p>{right} of {set.length} right{score > best ? (best ? ', a new best' : '') : `. Your best is ${best.toLocaleString()}`}.</p>
      {#if earned}<p class="xpline">+{earned} XP</p>{/if}
      <div class="row">
        <button class="btn primary" onclick={replay}>Play again</button>
        <a class="btn" href="#/train">Back to Play</a>
      </div>
    </div>
  {:else}
    <div class="hud"><span class="label">Transmission {n + 1} / {set.length}</span><span class="num">{score.toLocaleString()}</span></div>
    <p class="rx" id="q">
      <span class="sr">{cur.words.slice(0, heard).join(' ')}</span>
      {#each cur.words as w, i}<span aria-hidden="true" class:fuzz={i >= heard && phase !== 'shown'}>{w}</span>{' '}{/each}
    </p>
    {#if phase === 'listen'}
      <button class="btn primary wide buzz" onclick={buzz}>Buzz in <small>{radioPoints(heard, cur.words.length)} points now. Space bar works too.</small></button>
    {:else}
      <div class="tiles" role="radiogroup" aria-labelledby="q">
        {#each cur.q.choices as c, i}
          <button class="tile" style="--c: {COLORS[i]}" role="radio" aria-checked={picked === i} disabled={phase === 'shown'}
            class:right={phase === 'shown' && i === cur.q.correct} class:wrong={phase === 'shown' && i === picked && i !== cur.q.correct}
            class:dim={phase === 'shown' && i !== cur.q.correct && i !== picked} onclick={() => answer(i)}>
            <b aria-hidden="true">{'ABCD'[i]}</b><span>{term(c)}</span>
          </button>
        {/each}
      </div>
    {/if}
    {#if phase === 'shown'}
      <div class="verdictbar {picked === cur.q.correct ? 'good' : 'bad'}" role="status">
        <strong>{picked === cur.q.correct ? `+${gained}` : 'Say again'}</strong>
        <span>{picked === cur.q.correct ? `Buzzed after ${heard} of ${cur.words.length} words` : term(cur.fact.a)}</span>
        <button class="btn gold" onclick={next}>{n + 1 < set.length ? 'Next' : 'See score'}</button>
      </div>
    {/if}
  {/if}
</div>

<style>
  .rx { min-height: 6.5em; margin: calc(var(--u) * 2) 0; padding: calc(var(--u) * 2); border-radius: 16px; background: var(--fill); font: 600 1.25rem/1.5 var(--body); }
  .fuzz { color: transparent; border-radius: 4px; background: repeating-linear-gradient(90deg, var(--line) 0 3px, transparent 3px 5px), var(--fill); user-select: none; }
  .buzz { display: grid; gap: 2px; min-height: 96px; font-size: 1.25rem; }
  .buzz small { font-size: 0.8125rem; font-weight: 500; opacity: 0.85; }
</style>
