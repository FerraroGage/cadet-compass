<script lang="ts">
  // The Commands tab of Drill: which foot each marching command falls on, and what to do, grouped as in the drill manual.
  import { facts } from '../lib/store.svelte';
  import { splitCommand } from '../lib/drill';
  import Cite from '../lib/Cite.svelte';
  import { sayCommand } from '../lib/speak';

  const SECTIONS = ['Halts and steps', 'Flanks and to the rear', 'Column movements', 'Obliques', 'Eyes right and left', 'Color guard'];
  const all = facts().filter((f) => f.group === 'drill-foot');
  const rule = all.find((f) => f.id === 'usmc.drill.cmd-rule-right');
  // Programs without the foot-by-foot command set still get their own drill items, grouped by topic.
  const drill = facts().filter((f) => f.module === 'drill' && f.confidence !== 'verify');
  const topics = [...new Set(drill.map((f) => f.topic))];
  const quiz = (topic?: string) => `#/train/quiz?module=drill&group=drill-foot${topic ? '&topic=' + encodeURIComponent(topic) : ''}&n=10`;
</script>

{#if rule}<p class="label">{rule.text}</p>{/if}
{#if all.length}
  <a class="btn primary" style="margin-top: 12px" href={quiz()}>Quiz all commands</a>
  {#each SECTIONS as head}
    {@const list = all.filter((f) => f.topic === head && f !== rule).map((f) => ({ f, ...splitCommand(f.text) }))}
    {#if list.length}
      <h2 class="menuhead">{head}</h2>
      {#each list as { f, cmd, ctx, what } (f.id)}
        <details class="fold cmd">
          <summary><span><b>"{cmd}"</b>{#if ctx}<small>{ctx}</small>{/if}</span><span class="chip label">{f.a}</span></summary>
          <p>{what}</p>
          <button class="btn link hear" onclick={() => sayCommand(cmd)}>Hear it</button>
          <Cite fact={f} />
        </details>
      {/each}
      <p style="margin: 8px 0 0"><a class="chip" href={quiz(head)}>Quiz {head.toLowerCase()}</a></p>
    {/if}
  {/each}
{:else if drill.length}
  <a class="btn primary" style="margin-top: 12px" href="#/train/quiz?module=drill&n=10">Quiz drill</a>
  {#each topics as head}
    <h2 class="menuhead">{head}</h2>
    {#each drill.filter((f) => f.topic === head) as f (f.id)}
      <details class="fold cmd">
        <summary><span><b>{f.q}</b></span><span class="chip label">{f.a}</span></summary>
        <p>{f.text}</p>
        <Cite fact={f} />
      </details>
    {/each}
  {/each}
{:else}
  <p class="help">Drill items for your program are not published yet.</p>
{/if}

<style>
  .cmd summary > span:first-child { display: flex; flex-direction: column; padding: 8px 0; }
  .cmd summary small { font-weight: 400; color: var(--ink-2); }
  .cmd summary .chip { white-space: nowrap; }
  .cmd p { margin: 0; padding: 12px 16px 4px; }
  .hear { margin-left: 16px; }
</style>
