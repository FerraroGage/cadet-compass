<script lang="ts">
  // A short note on Home when the weekly content update brought changes for the cadet's program.
  import { app, save, branchName } from './store.svelte';
  import { unseenChanges, updateLine } from './changes';

  const b = app.bundle;
  const branch = app.profile?.branch || 'usmc';
  // A device that has never recorded a version starts from the one it has now, so a first visit shows nothing.
  $effect(() => { if (b && !app.seenVersion) save('seenVersion', b.version); });
  const entries = $derived(b ? unseenChanges(b.changelog, app.seenVersion, branch) : []);
  const line = $derived(updateLine(entries, branchName(branch) ? `${branchName(branch)} JROTC` : 'your program'));
</script>

{#if b && line}
  <div class="update" role="status">
    <p><strong>Study content updated.</strong> {line}</p>
    <div class="row">
      <a class="btn" href="#/settings/changes">See what changed</a>
      <button class="btn link" onclick={() => save('seenVersion', b.version)}>Dismiss</button>
    </div>
  </div>
{/if}

<style>
  .update { border: var(--rule); border-radius: var(--r); background: var(--sheet); padding: calc(var(--u) * 1.5); margin-top: calc(var(--u) * 2); }
  .update p { margin: 0 0 var(--u); }
  .update .row { margin: 0; }
</style>
