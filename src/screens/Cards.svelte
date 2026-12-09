<script lang="ts">
  import { term } from '../lib/terms';
  import { app, facts, branchName, effectiveWeights, grade, tick, award, today, fmtDate, setHidden } from '../lib/store.svelte';
  import { MODULES, quizzable, pickWeighted, modulePriority, summarize } from '../lib/quiz';
  import type { Grade } from '../lib/srs';
  import Cite from '../lib/Cite.svelte';
  import Skip from '../lib/Skip.svelte';
  import { stepFacts, withEvent, daysTo, focusModule, capOf } from '../lib/path';

  let { module }: { module?: string } = $props();
  const t = today();
  const scope = MODULES.find((m) => m.id === module);
  // From the Home guide: ?set= one rank set, ?max= the hardest difficulty for the cadet's year.
  const qs = new URLSearchParams(location.hash.split('?')[1] ?? '');
  const set = qs.get('set'), max = Number(qs.get('max')) || 3;
  const base = facts().filter((f) => quizzable(f, t) && (!scope || f.module === scope.id) && (f.difficulty ?? 2) <= max);
  const mine = set ? stepFacts(set, base) : base;
  const setName = set ? (set === 'cadet' ? 'Cadet rank' : branchName(set) + ' rank') : '';
  const byId = new Map(mine.map((f) => [f.id, f]));

  const session = qs.get('session') === '1';
  const order = withEvent(modulePriority(app.profile!.goals, app.placement?.done ? summarize(app.placement.answers) : null), app.profile!.eventType, daysTo(app.profile!.eventDate, t));
  const focus = MODULES.find((m) => m.id === focusModule(order, base, app.progress))!;
  // A sitting: everything due, then new cards. New cards per sitting equals the daily goal on the profile.
  function build() {
    const due = mine.filter((f) => app.progress[f.id] && app.progress[f.id].due <= t);
    const fresh = pickWeighted(mine.filter((f) => !app.progress[f.id]), 1e9, effectiveWeights()).sort((a, b) => order.indexOf(a.module) - order.indexOf(b.module)).slice(0, app.profile!.minutes);
    return [...due, ...fresh].map((f) => f.id);
  }
  const first = build();
  let queue = $state(first);
  let total = $state(first.length);
  let shown = $state(false);
  const fact = $derived(byId.get(queue[0]));
  const left = $derived(mine.filter((f) => !app.progress[f.id]).length);
  const nextDue = $derived(Object.entries(app.progress).filter(([id, c]) => byId.has(id) && c.due > t).map(([, c]) => c.due).sort()[0]);

  async function answer(g: Grade) {
    const id = queue[0];
    await grade(id, g);
    queue = g === 0 ? [...queue.slice(1), id] : queue.slice(1);
    shown = false;
    await tick();
    if (!queue.length) await award('lesson');
  }
  // Skipped: off the list and out of the count, so it earns nothing.
  async function skip() {
    await setHidden([queue[0]], true);
    queue = queue.slice(1);
    total--;
    shown = false;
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

<h1>{session ? "Today's session" : setName ? setName + ' cards' : scope ? scope.name + ' cards' : 'Cards'}</h1>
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
        <Cite {fact} />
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
    <h2 class="donehead">{session ? (total ? 'Cards done' : 'No cards waiting') : total ? 'Lesson complete' : 'Nothing due'}</h2>
    <div class="in">
      <p>You have finished today's cards{setName ? ' for ' + setName.toLowerCase() + 's' : scope ? ' for ' + scope.name : ''}.</p>
      {#if nextDue}<p>Next review: {fmtDate(nextDue)}.</p>{/if}
      <p><span class="num">{left}</span> cards not started yet.</p>
      {#if session}
        <div class="row"><a class="btn primary" href="#/train/quiz?module={focus.id}&n=5&max={capOf(app.profile!).max}&session=1">Last part: 5 {focus.name} questions</a></div>
      {/if}
      <div class="row">
        {#if left && !session}<button class="btn primary" onclick={more}>Add {Math.min(left, app.profile!.minutes)} new cards</button>{/if}
        {#if set || session || qs.has('max')}<a class="btn" href="#/hub">Back to Home</a>{:else}<a class="btn" href="#/learn{scope ? '/' + scope.id : ''}">Back to Learn</a>{/if}
      </div>
    </div>
  </div>
{/if}

<style>
  .donehead { margin: 0; padding: 14px 16px 0; font-size: 1.125rem; }
  .tap { cursor: pointer; }
  kbd { display: none; font: inherit; font-size: 0.75em; opacity: 0.55; margin-left: 6px; }
  @media (min-width: 800px) { kbd { display: inline; } }
</style>
