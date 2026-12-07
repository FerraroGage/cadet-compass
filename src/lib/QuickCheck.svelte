<script lang="ts">
  // Quick check: three questions right on Home, no higher than the cadet's year.
  // Due cards come first, then what the study path is on, then anything else at their level.
  import { term } from './terms';
  import Ask from './Ask.svelte';
  import { app, facts, grade, tick, award, today } from './store.svelte';
  import { quizzable, buildQuestion, shuffle, type Question } from './quiz';
  import { fits, type Cap } from './path';
  import type { Fact } from './bundle';

  let { cap, focus = [] }: { cap: Cap; focus?: Fact[] } = $props();
  const N = 3;
  const t = today();
  const all = facts();

  function deal() {
    const pool = all.filter((f) => quizzable(f, t) && fits(f, cap));
    const due = shuffle(pool.filter((f) => app.progress[f.id] && app.progress[f.id].due <= t));
    const next = shuffle(focus.filter((f) => !app.progress[f.id]?.reps));
    const rest = shuffle(pool);
    const picked: { fact: Fact; q: Question }[] = [];
    for (const f of [...due, ...next, ...rest]) {
      if (picked.length === N) break;
      if (picked.some((x) => x.fact.id === f.id)) continue;
      const q = buildQuestion(f, all);
      if (q) picked.push({ fact: f, q });
    }
    return picked;
  }
  let set = $state(deal());
  let n = $state(0);
  let picked = $state(-1);
  let right = $state(0);
  let done = $state(false);
  const cur = $derived(set[n]);

  async function answer(i: number) {
    if (picked >= 0) return;
    picked = i;
    const ok = i === cur.q.correct;
    if (ok) right++;
    // A right answer counts a new card as learned; a card already on a schedule keeps it.
    if (!ok) await grade(cur.fact.id, 0);
    else if (!app.progress[cur.fact.id]) await grade(cur.fact.id, 2);
    await tick();
  }
  async function next() {
    if (n + 1 < set.length) { n++; picked = -1; return; }
    done = true;
    await award('quiz', { score: right / set.length });
  }
  function again() { set = deal(); n = 0; picked = -1; right = 0; done = false; }
</script>

{#if set.length >= 2}
  <section class="qc" aria-labelledby="qc-h">
    <div class="qchead">
      <span class="flag">Quick check</span>
      <span class="num">{done ? `${right} / ${set.length}` : `${n + 1} / ${set.length}`}</span>
    </div>
    {#if done}
      <h2 id="qc-h">{right === set.length ? 'All right.' : `${right} of ${set.length} right.`}</h2>
      <p>{right === set.length ? 'Those are squared away.' : 'The ones you missed come back in your cards.'}</p>
      <button class="btn primary" onclick={again}>Three more</button>
    {:else}
      <h2 id="qc-h" class="ask"><Ask fact={cur.fact} q={cur.q} /></h2>
      <div class="opts" role="radiogroup" aria-labelledby="qc-h">
        {#each cur.q.choices as c, i}
          <button class="pick" role="radio" aria-checked={picked === i} disabled={picked >= 0}
            class:right={picked >= 0 && i === cur.q.correct} class:wrong={picked === i && i !== cur.q.correct} onclick={() => answer(i)}><span>{term(c)}</span></button>
        {/each}
      </div>
      {#if picked >= 0}
        <p class="verdict {picked === cur.q.correct ? 'good' : 'bad'}" role="status">{picked === cur.q.correct ? 'Correct' : `Not quite. ${term(cur.fact.a)}.`}</p>
        <button class="btn primary" onclick={next}>{n + 1 < set.length ? 'Next' : 'Finish'}</button>
      {/if}
    {/if}
  </section>
{/if}

<style>
  .qc { margin-top: 16px; padding: 16px; border: var(--rule); border-top: 4px solid var(--branch); border-radius: var(--r); background: var(--sheet); color: var(--ink); }
  .qchead { display: flex; justify-content: space-between; align-items: center; }
  .qc h2 { margin: 10px 0 12px; font-size: 1.125rem; line-height: 1.35; }
  .opts { display: grid; gap: 8px; margin-bottom: 12px; }
  .opts .pick { min-height: 48px; }
  .verdict { margin: 0 0 12px; }
</style>
