<script lang="ts">
  import { term } from '../lib/terms';
  import { app, facts, effectiveWeights, grade, tick, award, today, fmtDate, setHidden } from '../lib/store.svelte';
  import { MODULES, quizzable, pickWeighted, modulePriority, summarize } from '../lib/quiz';
  import type { Grade } from '../lib/srs';
  import Cite from '../lib/Cite.svelte';
  import Skip from '../lib/Skip.svelte';

  let { module }: { module?: string } = $props();
  const t = today();
  const scope = MODULES.find((m) => m.id === module);
  const mine = facts().filter((f) => quizzable(f, t) && (!scope || f.module === scope.id));
  const byId = new Map(mine.map((f) => [f.id, f]));

  // A sitting: everything due, then new cards. New cards per sitting equals the daily minutes on the profile.
  function build() {
    const order = modulePriority(app.profile!.goals, app.placement?.done ? summarize(app.placement.answers) : null);
    const due = mine.filter((f) => app.progress[f.id] && app.progress[f.id].due <= t);
    const fresh = pickWeighted(mine.filter((f) => !app.progress[f.id]), 1e9, effectiveWeights()).sort((a, b) => order.indexOf(a.module) - order.indexOf(b.module)).slice(0, app.profile!.minutes);
    return [...due, ...fresh].map((f) => f.id);
  }
  const first = build();
  let queue = $state(first);
  let total = $state(first.length);
  let shown = $state(false);
  let src = $state(false);
  const fact = $derived(byId.get(queue[0]));
  const left = $derived(mine.filter((f) => !app.progress[f.id]).length);
  const nextDue = $derived(Object.entries(app.progress).filter(([id, c]) => byId.has(id) && c.due > t).map(([, c]) => c.due).sort()[0]);

  async function answer(g: Grade) {
    const id = queue[0];
    await grade(id, g);
    queue = g === 0 ? [...queue.slice(1), id] : queue.slice(1);
    shown = false;
    src = false;
    await tick();
    if (!queue.length) await award('lesson');
  }
  // Skipped: off the list and out of the count, so it earns nothing.
  async function skip() {
    await setHidden([queue[0]], true);
    queue = queue.slice(1);
    total--;
    shown = false;
    src = false;
    if (!queue.length && total) await award('lesson');
  }
  function more() { queue = build(); total = queue.length; }
  const norm = (s: string) => s.trim().replace(/.$/, '').toLowerCase();
  // Show the answer once: the full text when it already contains the answer, otherwise the answer and then the text.
  const textHasAnswer = $derived(!!fact && norm(fact.text).includes(norm(fact.a)));
  const flip = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('a, button')) shown = true; };
  function keys(e: KeyboardEvent) {
    if (!fact || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.target as HTMLElement).closest('a, button, input, textarea, select')) return;
    if (!shown && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); shown = true; }
    else if (shown && e.key === '1') answer(0);
    else if (shown && e.key === '2') answer(2);
  }
</script>

<svelte:window onkeydown={keys} />

<h1>{scope ? scope.name + ' cards' : 'Cards'}</h1>
{#if total}<div class="meter" role="progressbar" aria-label="Cards done" aria-valuemin="0" aria-valuemax={total} aria-valuenow={total - queue.length}><i style="width: {((total - queue.length) / total) * 100}%"></i></div>{/if}

{#if fact}
  <p class="label">Card {total - queue.length + 1} of {Math.max(total, total - queue.length + 1)}</p>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions, a11y_no_noninteractive_tabindex -->
  <article class="card" class:tap={!shown} role={shown ? undefined : 'button'} tabindex={shown ? undefined : 0} aria-label={shown ? undefined : 'Show answer'} onclick={shown ? undefined : flip}>
    <div class="top"><span class="label">{MODULES.find((m) => m.id === fact.module)?.name}</span><span class="label">{fact.topic}</span></div>
    <div class="q">{term(fact.q)}</div>
    {#if shown}
      <div class="a" aria-live="polite">
        {#if !textHasAnswer || !fact.text}<strong>{term(fact.a)}</strong>{/if}
        {#if fact.text}<p>{term(fact.text)}</p>{/if}
        <button class="info" type="button" aria-label="Source" aria-expanded={src} onclick={() => (src = !src)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 11v6" stroke-linecap="round" /><circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none" /></svg>
        </button>
        {#if src}<Cite {fact} />{/if}
      </div>
    {/if}
  </article>
  <Skip onskip={skip} />
  {#if shown}
    <div class="row fill grade" style="margin-top: 16px">
      <button class="btn" onclick={() => answer(0)}>Missed it <kbd>1</kbd></button>
      <button class="btn primary" onclick={() => answer(2)}>Got it <kbd>2</kbd></button>
    </div>
  {:else}
    <div class="row"><button class="btn primary" onclick={() => (shown = true)}>Show answer</button></div>
  {/if}
{:else}
  <div class="block">
    <div class="head"><span class="n">0</span><span class="t">{total ? 'Lesson complete' : 'Nothing due'}</span></div>
    <div class="in">
      <p>You have finished today's cards{scope ? ' for ' + scope.name : ''}.</p>
      {#if nextDue}<p>Next review: {fmtDate(nextDue)}.</p>{/if}
      <p><span class="num">{left}</span> cards not started yet.</p>
      <div class="row">
        {#if left}<button class="btn primary" onclick={more}>Add {Math.min(left, app.profile!.minutes)} new cards</button>{/if}
        <a class="btn" href="#/learn{scope ? '/' + scope.id : ''}">Back to Learn</a>
      </div>
    </div>
  </div>
{/if}

<style>
  .tap { cursor: pointer; }
  .info { min-width: 44px; min-height: 44px; display: inline-flex; align-items: center; justify-content: center; background: none; border: 0; padding: 0; color: inherit; opacity: 0.7; cursor: pointer; }
  .info:hover, .info[aria-expanded='true'] { opacity: 1; }
  kbd { display: none; font: inherit; font-size: 0.75em; opacity: 0.55; margin-left: 6px; }
  @media (min-width: 800px) { kbd { display: inline; } }
</style>
