<script lang="ts">
  // Drill commands: which foot each marching command falls on, and what to do, grouped as in the drill manual.
  import { facts } from '../lib/store.svelte';
  import { splitCommand } from '../lib/drill';
  import Cite from '../lib/Cite.svelte';

  const SECTIONS = ['Halts and steps', 'Flanks and to the rear', 'Column movements', 'Obliques', 'Eyes right and left', 'Color guard'];
  const all = facts().filter((f) => f.group === 'drill-foot');
  const rule = all.find((f) => f.id === 'usmc.drill.cmd-rule-right');
  const quiz = (topic?: string) => `#/train/quiz?module=drill&group=drill-foot${topic ? '&topic=' + encodeURIComponent(topic) : ''}&n=10`;
</script>

<h1>Drill commands</h1>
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
          <Cite fact={f} />
        </details>
      {/each}
      <p style="margin: 8px 0 0"><a class="chip" href={quiz(head)}>Quiz {head.toLowerCase()}</a></p>
    {/if}
  {/each}
{:else}
  <p class="help">The drill commands are in the Marine Corps content set. Your branch's are not published yet.</p>
{/if}

<style>
  .cmd summary > span:first-child { display: flex; flex-direction: column; padding: 8px 0; }
  .cmd summary small { font-weight: 400; color: var(--ink-2); }
  .cmd summary .chip { white-space: nowrap; }
  .cmd p { margin: 0; padding: 12px 16px 4px; }
</style>
