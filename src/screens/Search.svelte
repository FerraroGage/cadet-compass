<script lang="ts">
  // Search everything in the program; a result opens on its row in Learn.
  import { facts } from '../lib/store.svelte';
  import { MODULES } from '../lib/quiz';
  import { search } from '../lib/search';
  import { term } from '../lib/terms';

  let q = $state(new URLSearchParams(location.hash.split('?')[1] ?? '').get('q') ?? '');
  const all = facts(true);
  const found = $derived(search(q, all));
  // Keep the words in the address, so Back from a result returns to the same list.
  $effect(() => { history.replaceState(null, '', `#/search${q ? '?q=' + encodeURIComponent(q) : ''}`); });
</script>

<h1>Search</h1>
<label class="field"><span class="label">Rank, ribbon, term, command or anything else</span>
  <!-- svelte-ignore a11y_autofocus -->
  <input type="search" bind:value={q} autofocus autocomplete="off" enterkeyhint="search" />
</label>
{#if q.trim()}
  <p class="help" role="status">{found.length ? `${found.length}${found.length === 40 ? '+' : ''} found` : 'Nothing found. Try fewer words.'}</p>
  <ul class="menu">
    {#each found as f (f.id)}
      <li><a href="#/learn/{f.module}?find={encodeURIComponent(f.id)}"><span><b>{term(f.a)}</b><small>{MODULES.find((m) => m.id === f.module)?.name} / {f.topic}</small></span></a></li>
    {/each}
  </ul>
{/if}
