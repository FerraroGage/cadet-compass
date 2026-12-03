<script lang="ts">
  // A small (i) button that shows a source note when tapped. Every source line in the app sits behind one.
  import type { Snippet } from 'svelte';
  let { children, label = 'Source' }: { children: Snippet; label?: string } = $props();
  let open = $state(false);
</script>

<span class="info-wrap">
  <button class="info" type="button" aria-label={label} aria-expanded={open} onclick={(e) => { e.stopPropagation(); open = !open; }}>
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M12 11v6" stroke-linecap="round" /><circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none" /></svg>
  </button>
  {#if open}<span class="cite info-body">{@render children()}</span>{/if}
</span>

<style>
  .info-wrap { display: block; }
  .info { display: inline-flex; align-items: center; justify-content: center; min-width: 44px; min-height: 44px; margin-left: -12px; padding: 0; border: 0; background: none; color: var(--ink-2); cursor: pointer; }
  .info:hover, .info[aria-expanded='true'] { color: var(--ink); }
  .info-body { display: block; margin: 0 0 4px; }
</style>
