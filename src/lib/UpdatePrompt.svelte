<script lang="ts">
  // Inside the Android app, once a day: if GitHub has a newer release, download it and open Android's installer.
  // "Later" hides it until tomorrow's check.
  import { checkForUpdate, type Release } from './update';
  import Update from './Update.svelte';
  let found = $state<Release | null>(null);
  checkForUpdate(true).then((r) => (found = r)).catch(() => {}); // offline or GitHub busy: try again tomorrow
  const later = () => (found = null);
</script>

{#if found}
  <div class="apkpop" role="dialog" aria-labelledby="upd-title">
    <h2 id="upd-title">Update Cadet Compass</h2>
    <Update release={found} onlater={later} auto />
  </div>
{/if}

<style>
  .apkpop { position: fixed; left: 12px; right: 12px; bottom: calc(72px + env(safe-area-inset-bottom)); z-index: 4; max-width: 30rem; margin: 0 auto; padding: 16px; border: var(--rule); border-radius: var(--r); background: var(--sheet); color: var(--ink); box-shadow: 0 8px 32px #0005; animation: slideup 0.3s var(--ease); }
  .apkpop h2 { margin: 0 0 6px; }
</style>
