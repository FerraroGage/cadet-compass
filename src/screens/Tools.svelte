<script lang="ts">
  // Tools: things a cadet uses, not studies. Uniform tools are Marine Corps only (their data is).
  import { app, facts } from '../lib/store.svelte';
  const usmc = $derived(app.profile?.branch === 'usmc');
  // Other programs get what their own content supports: the ribbon order and uniform items they have.
  const mine = facts();
  const ribbons = mine.filter((f) => f.group === 'ribbon' && f.order && f.confidence !== 'verify').length >= 4;
  const uniform = mine.some((f) => f.module === 'uniform');
  const OTHER: [string, string, string, string][] = [
    ...(ribbons ? [['#/train/order/ribbons', 'Ribbon order', 'Practice putting your ribbons in order of precedence.', 'M4 7h5v4H4zM10 7h5v4h-5zM16 7h4v4h-4zM7 13h5v4H7zM13 13h5v4h-5z'] as [string, string, string, string]] : []),
    ...(ribbons ? [['#/learn/ribbons', 'Ribbon chart', 'Every ribbon in order, with what it is for.', 'M12 3v18M5 8h14M7 14h10'] as [string, string, string, string]] : []),
    ...(uniform ? [['#/learn/uniform', 'Uniform items', 'What your program says about wearing the uniform.', 'M9 11l3 3 8-8M4 5h3M4 12h3M4 19h3M10 19h10'] as [string, string, string, string]] : []),
  ];
  // [link, name, what it does, icon path on a 24 grid, Marine Corps only]
  const TOOLS: [string, string, string, string, boolean][] = [
    ['#/tools/rack', 'Ribbon rack builder', 'Pick your ribbons and devices. It sorts them and lays out the rack.', 'M4 7h5v4H4zM10 7h5v4h-5zM16 7h4v4h-4zM7 13h5v4H7zM13 13h5v4h-5z', true],
    ['#/tools/placement', 'Placement guide', 'Where rank, ribbons, badges and nametag go on each uniform.', 'M12 3v18M5 8h14M7 14h10', true],
    ['#/tools/checklist', 'Inspection checklist', 'Check your uniform line by line before you fall in.', 'M9 11l3 3 8-8M4 5h3M4 12h3M4 19h3M10 19h10', true],
    ['#/tools/drill', 'Drill commands', 'Which foot each command falls on, and what to do, for steps, flanks, columns, obliques and the color guard.', 'M9 4a2.5 2.5 0 0 1 2.5 2.5C11.5 9 10 10 10 12H7c0-2-1-3-1-5.5A2.5 2.5 0 0 1 9 4zM7 14.5h3v.5a1.5 1.5 0 0 1-3 0zM15 8a2.5 2.5 0 0 1 3 2.5c0 2.5-1 3.5-1 5.5h-3c0-2-1-3-1-5 0-1.8.8-3 2-3zM14 18.5h3v.5a1.5 1.5 0 0 1-3 0z', false],
    ['#/tools/sizing', 'Sizing calculator', 'Enter your measurements to find your utility size and learn how to measure for the rest.', 'M3 17h18v3H3zM6 17v-3M10 17v-3M14 17v-3M18 17v-3M12 3v9M8 8l4-5 4 5', true],
  ];
</script>

<h1>Tools</h1>
<p class="label">Quick help for uniform prep and drill.</p>
{#each [['Uniform', true], ['Drill', false]] as [head, uni]}
  {@const list = TOOLS.filter((x) => x[4] === uni && (usmc || !x[4]))}
  {#if list.length}
    <h2 class="menuhead">{head}</h2>
    <ul class="menu">
      {#each list as [href, name, note, icon]}
        <li><a {href}><span class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={icon} /></svg></span><span><b>{name}</b><small>{note}</small></span></a></li>
      {/each}
    </ul>
  {/if}
{/each}
{#if !usmc && OTHER.length}
  <h2 class="menuhead">Uniform</h2>
  <ul class="menu">
    {#each OTHER as [href, name, note, icon]}
      <li><a {href}><span class="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={icon} /></svg></span><span><b>{name}</b><small>{note}</small></span></a></li>
    {/each}
  </ul>
{/if}
{#if app.dev}<a class="btn" style="margin-top: 16px" href="#/dev">Dev tools</a>{/if}
{#if !usmc}<p class="help" style="margin-top: 16px">The rack builder, placement guide, checklist and sizing calculator need measurements published only for Marine Corps JROTC so far, so they are not shown for your program.</p>{/if}
