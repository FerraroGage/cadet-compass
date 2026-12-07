<script lang="ts">
  // Step-by-step install help: the APK on Android, Add to Home Screen on iPhone and iPad.
  import { APK_URL } from './apk';
  let { os }: { os: 'android' | 'ios' } = $props();
</script>

{#if os === 'android'}
  <ol class="steps">
    <li>Tap <b>Download the app</b>. It opens this project's GitHub page.</li>
    <li>Under <b>Assets</b>, tap the file that ends in <b>.apk</b>.</li>
    <li>When it finishes downloading, tap <b>Open</b> on the notice, or find it in your Downloads.</li>
    <li>If your phone asks, allow installs from your browser, then go back and tap <b>Install</b>.</li>
  </ol>
  <a class="btn primary wide" href={APK_URL} target="_blank" rel="noopener">Download the app</a>
{:else}
  <ol class="steps">
    <li>Open this page in <b>Safari</b>. Chrome works too on newer iPhones.</li>
    <li>Tap the <b>Share</b> button, the square with an arrow pointing up. On newer versions it can be under the <b>…</b> menu.</li>
    <li>Scroll down and tap <b>Add to Home Screen</b>.</li>
    <li>Tap <b>Add</b>. Cadet Compass now opens from its own icon, full screen.</li>
  </ol>
{/if}

<style>
  .steps { margin: 8px 0 12px; padding-left: 1.4em; display: grid; gap: 6px; }
  .steps li { padding-left: 4px; }
</style>
