<script lang="ts">
  // "Not in my program": hides this item from every quiz, card and game. It earns nothing, and an answer
  // already given to it stops counting. Hidden items are listed in Settings, where they can be turned back on.
  // `after`: the question was already answered (wrong), so the wording says it will not count.
  // The first time the button appears, a short tip explains it before the cadet can use it by accident.
  import { app, save } from './store.svelte';
  // `tip`: off where a clock is running, so the tip never costs time.
  let { onskip, after = false, tip = true }: { onskip: () => void; after?: boolean; tip?: boolean } = $props();
  const close = () => save('skipTip', true);
  const focus = (el: HTMLElement) => el.focus();
</script>

<svelte:window onkeydown={(e) => { if (tip && !app.skipTip && e.key === 'Escape') void close(); }} />

<button class="skip" type="button" onclick={onskip}>
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></svg>
  {after ? 'Not in my program? Don’t count it' : 'Not in my program? Skip it'}
</button>

{#if tip && !app.skipTip}
  <div class="tipscrim" aria-hidden="true"></div>
  <div class="skiptip" role="dialog" aria-modal="true" aria-labelledby="skiptip-h" aria-describedby="skiptip-p">
    <h2 id="skiptip-h">Not in your program?</h2>
    <p id="skiptip-p">If your unit doesn't teach something, like a uniform you don't wear, tap <b>Not in my program</b> under the question. It's taken out of every quiz, card and game, and it doesn't count against you.</p>
    <p>Changed your mind? Turn it back on in Settings, under Hidden questions.</p>
    <button class="btn primary wide" onclick={close} {@attach focus}>Got it</button>
  </div>
{/if}

<style>
  .tipscrim { position: fixed; inset: 0; z-index: 5; background: #0006; }
  .skiptip { position: fixed; left: 12px; right: 12px; top: 50%; transform: translateY(-50%); z-index: 6; max-width: 26rem; margin: 0 auto; padding: 20px 16px 16px; border: var(--rule); border-radius: var(--r); background: var(--sheet); color: var(--ink); }
  .skiptip h2 { margin: 0 0 8px; }
  .skiptip p { margin: 0 0 12px; }
</style>
