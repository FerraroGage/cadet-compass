<script lang="ts">
  // Drill: the commands, the numbers you march by, practice giving commands aloud, and a card to print.
  import { app, facts, grade, tick, branchName } from '../lib/store.svelte';
  import { calls, cadence } from '../lib/drillParts';
  import { sayCommand, canSpeak } from '../lib/speak';
  import { shuffle } from '../lib/quiz';
  import DrillCommands from './DrillCommands.svelte';
  import FactTable from '../lib/FactTable.svelte';
  import Cite from '../lib/Cite.svelte';

  let { tab = 'commands' }: { tab?: string } = $props();
  const TABS = [['commands', 'Commands'], ['cadence', 'Cadence'], ['give', 'Give the command'], ['card', 'Drill card']];
  const pool = facts();
  const all = calls(pool);
  const steps = cadence(pool);
  const any = pool.some((f) => f.module === 'drill');

  // Give the command: read what the unit should do, say the command out loud, then check it.
  const N = 8;
  let deck = $state(shuffle(all).slice(0, N));
  let n = $state(0);
  let shown = $state(false);
  let right = $state(0);
  let how = $state('');
  const cur = $derived(deck[n]);
  async function mark(ok: boolean) {
    if (ok) right++;
    await grade(cur.fact.id, ok ? 2 : 0);
    void tick();
    n++;
    shown = false;
    how = '';
  }
  const again = () => { deck = shuffle(all).slice(0, N); n = 0; right = 0; shown = false; };
  const hear = (cmd: string) => (how = sayCommand(cmd));
</script>

<h1>Drill</h1>
{#if !any}
  <p class="notice">Drill for {branchName(app.profile!.branch)} JROTC is not published yet. It is added once it is checked against the program's own drill manual.</p>
{:else}
  <nav class="tabs" aria-label="Drill" {@attach (el) => { el.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }}>
    {#each TABS as [id, name]}<a href="#/drill/{id}" aria-current={tab === id ? 'page' : undefined}>{name}</a>{/each}
  </nav>

  {#if tab === 'cadence'}
    {#if steps.length}
      <p class="help">Step lengths and cadence from your program's drill manual.</p>
      <FactTable rows={steps} />
    {:else}
      <p class="help">Your program's sourced drill content has no step or cadence items yet.</p>
    {/if}

  {:else if tab === 'give'}
    {#if all.length < 3}
      <p class="help">Not enough sourced commands for your program yet to practise this.</p>
    {:else if n >= deck.length}
      <h2>{right} of {deck.length} given right</h2>
      <p class="help">Misses come back in your cards.</p>
      <div class="row"><button class="btn primary" onclick={again}>Go again</button></div>
    {:else}
      <p class="label">{n + 1} of {deck.length}</p>
      <article class="card">
        <p class="label">{cur.ctx ? `What happens (${cur.ctx})` : 'The question'}</p>
        <p class="prompt">{cur.prompt}</p>
        {#if shown}
          <div class="a" aria-live="polite">
            <p class="call">{cur.cmd}</p>
            {#if cur.foot}<p>Command of execution: <strong>{cur.foot}</strong></p>{/if}
            <button class="btn" onclick={() => hear(cur.cmd)}>Hear it</button>
            {#if how === 'beep'}<p class="help">This device has no voice, so you heard a beep. Read the command above.</p>{/if}
            <Cite fact={cur.fact} />
          </div>
        {/if}
      </article>
      {#if !shown}
        <p class="help">Say the command out loud, the way you would on the drill field. Then check it.</p>
        <div class="row"><button class="btn primary" onclick={() => (shown = true)}>Show the command</button></div>
      {:else}
        <div class="row fill">
          <button class="btn primary" onclick={() => mark(true)}>I had it</button>
          <button class="btn" onclick={() => mark(false)}>I missed it</button>
        </div>
      {/if}
      {#if !canSpeak()}<p class="help">Your device can't speak commands, so Hear it plays a beep.</p>{/if}
    {/if}

  {:else if tab === 'card'}
    <p class="help">A pocket card of your program's commands and step lengths.</p>
    <div class="row"><button class="btn" onclick={() => print()}>Print</button></div>
    <section class="dcard">
      {#if all.length}
        <h2>Commands</h2>
        <table>
          <thead><tr><th scope="col">Command</th><th scope="col">{all[0].foot ? 'Given on' : 'Used for'}</th></tr></thead>
          <tbody>{#each all as c (c.fact.id)}<tr><td><b>{c.cmd}</b>{#if c.ctx}<small> {c.ctx}</small>{/if}</td><td>{c.foot || c.prompt}</td></tr>{/each}</tbody>
        </table>
      {/if}
      {#if steps.length}
        <h2>Steps and cadence</h2>
        <table>
          <tbody>{#each steps as f (f.id)}<tr><td>{f.q}</td><td><b>{f.a}</b></td></tr>{/each}</tbody>
        </table>
      {/if}
      <p class="help">From {[...new Set([...all.map((c) => c.fact), ...steps].map((f) => f.source.title))].join('; ')}.</p>
    </section>

  {:else}
    <DrillCommands />
  {/if}
{/if}

<style>
  .prompt { font-size: 1.0625rem; margin: 4px 0 0; }
  .call { font-size: 1.375rem; font-weight: 700; margin: 0 0 4px; }
  .dcard table { width: 100%; }
  .dcard small { display: block; color: var(--ink-2); }
</style>
