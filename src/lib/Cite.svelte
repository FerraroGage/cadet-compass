<script lang="ts">
  import type { Fact } from './bundle';
  import { isStale } from './quiz';
  import { fmtDate, today } from './store.svelte';
  import Info from './Info.svelte';
  import { app } from './store.svelte';
  import { CONTACT_EMAIL } from '../legal/terms';
  let { fact }: { fact: Fact } = $props();
  // Plain mailto, so it works offline: the mail app keeps it until it can send.
  const report = $derived(`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`Mistake in ${fact.id}`)}&body=${encodeURIComponent(
    [`Fact: ${fact.id}`, `Question: ${fact.q}`, `Answer: ${fact.a}`, `Source: ${fact.source.title}, ${fact.source.locator}`, `App version: ${__APP_VERSION__}`, `Content version: ${app.bundle?.version ?? 'unknown'}`, '', "What's wrong:", ''].join('\n'))}`);
</script>

<div class="cite">
  <Info>
    Source: <a href={fact.source.url} target="_blank" rel="noopener noreferrer">{fact.source.title}</a>, {fact.source.locator}.
    {fact.edition}. Verified {fmtDate(fact.verified_on)}.
    <a class="btn link report" href={report} onclick={(e) => e.stopPropagation()}>Report a mistake</a>
  </Info>
  <!-- An out-of-date fact stays visible, so it is never hidden behind the button. -->
  {#if isStale(fact, today())}<span>Past its 30-day review date.</span>{/if}
</div>

<style>
  .report { display: inline-flex; min-height: 44px; align-items: center; padding: 0; }
</style>
