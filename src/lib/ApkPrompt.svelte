<script lang="ts">
  // A one-time install offer on the website: the APK on Android, Add to Home Screen on iPhone and iPad.
  // "Not now" asks again next visit; "Don't ask again" is saved, and the same help stays in Settings.
  import { app, save } from './store.svelte';
  import { platform } from './apk';
  import InstallGuide from './InstallGuide.svelte';
  const os = platform();
  let later = $state(false);
  const show = $derived(!!os && !app.apkSkip && !later);
</script>

{#if show && os}
  <div class="apkpop" role="dialog" aria-labelledby="apk-title">
    <h2 id="apk-title">{os === 'android' ? 'Get the Android app' : 'Add Cadet Compass to your home screen'}</h2>
    <p>{os === 'android' ? 'The app opens faster, works offline, and has its own icon. It is free, from this project’s GitHub page.' : 'It opens from its own icon, full screen, like an app. Nothing to download from the App Store.'}</p>
    <InstallGuide {os} />
    <div class="apkrow">
      <button class="btn" onclick={() => (later = true)}>Not now</button>
      <button class="btn" onclick={() => save('apkSkip', true)}>Don't ask again</button>
    </div>
    <p class="help">You can find these steps later in Settings.</p>
  </div>
{/if}

<style>
  .apkpop { position: fixed; left: 12px; right: 12px; bottom: calc(72px + env(safe-area-inset-bottom)); z-index: 4; max-width: 30rem; max-height: calc(100dvh - 140px); overflow-y: auto; margin: 0 auto; padding: 16px; border: var(--rule); border-radius: var(--r); background: var(--sheet); color: var(--ink); box-shadow: 0 8px 32px #0005; animation: slideup 0.3s var(--ease); }
  .apkpop h2 { margin: 0 0 6px; }
  .apkrow { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin: 8px 0; }
  .apkpop .help { margin: 0; }
</style>
