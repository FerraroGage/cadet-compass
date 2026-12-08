<script lang="ts">
  // Installs an update found on GitHub. Android needs "Install unknown apps" allowed once for Cadet Compass,
  // then shows its own Install screen for each update.
  import { native, type Release } from './update';
  let { release, onlater }: { release: Release; onlater?: () => void } = $props();
  let phase = $state<'ready' | 'allow' | 'busy' | 'failed'>('ready');
  let problem = $state('');
  const mb = $derived(release.size ? ` (${Math.max(1, Math.round(release.size / 1e6))} MB)` : '');

  async function go() {
    problem = '';
    const { canInstall } = await native.info();
    if (!canInstall) { phase = 'allow'; return; }
    phase = 'busy';
    try { await native.install({ url: release.url }); phase = 'ready'; }
    catch (e) { problem = (e as Error).message; phase = 'failed'; }
  }
</script>

<p>Version {release.version} is out. You have {release.current}.</p>
{#if phase === 'allow'}
  <p>Android asks you to allow updates from Cadet Compass one time. Turn on <b>Allow from this source</b>, come back, and tap Update again.</p>
  <div class="row"><button class="btn primary" onclick={() => native.openInstallSettings()}>Open Android settings</button><button class="btn" onclick={go}>Update</button></div>
{:else}
  {#if phase === 'failed'}<p class="err" role="alert">{problem}</p>{/if}
  <div class="row">
    <button class="btn primary" disabled={phase === 'busy'} onclick={go}>{phase === 'busy' ? 'Downloading…' : `Update${mb}`}</button>
    {#if onlater}<button class="btn" disabled={phase === 'busy'} onclick={onlater}>Later</button>{/if}
  </div>
  <p class="help">Your progress stays. Android will ask you to tap Install.</p>
{/if}
