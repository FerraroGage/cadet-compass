<script lang="ts">
  import type { Fact } from './bundle';
  import { isStale } from './quiz';
  import { fmtDate, today } from './store.svelte';
  import Info from './Info.svelte';
  let { fact }: { fact: Fact } = $props();
</script>

<div class="cite">
  <Info>
    Source: <a href={fact.source.url} target="_blank" rel="noopener noreferrer">{fact.source.title}</a>, {fact.source.locator}.
    {fact.edition}. Verified {fmtDate(fact.verified_on)}.
  </Info>
  <!-- An out-of-date fact stays visible, so it is never hidden behind the button. -->
  {#if isStale(fact, today())}<span>Past its 30-day review date.</span>{/if}
</div>
