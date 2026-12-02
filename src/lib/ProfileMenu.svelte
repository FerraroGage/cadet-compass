<script lang="ts">
  // The profile button at the top right and its menu: who is signed in, Profile, Settings, and sign in or out.
  import { app } from './store.svelte';
  import { configured, signOut, unsynced } from './backend';
  import Avatar from './Avatar.svelte';

  let open = $state(false);
  let confirming = $state(false);
  let busy = $state(false);
  let root: HTMLElement;

  function close() { open = false; confirming = false; }
  function away(e: Event) { if (open && !root.contains(e.target as Node)) close(); }
  function key(e: KeyboardEvent) { if (open && e.key === 'Escape') { close(); (root.querySelector('button') as HTMLButtonElement)?.focus(); } }
  async function out() {
    busy = true;
    await signOut();
  }
</script>

<svelte:window onpointerdown={away} onkeydown={key} onhashchange={close} />

<div class="pm" bind:this={root}>
  <button class="who" aria-haspopup="menu" aria-expanded={open} aria-label={app.user ? 'Account menu' : 'Guest profile menu'} onclick={() => { open = !open; confirming = false; }}>
    <Avatar id={app.profile?.avatar ?? 0} size={34} />
    {#if configured && !app.user}<span class="dot" aria-hidden="true"></span>{/if}
  </button>

  {#if open}
    <div class="menu-pop" role="menu">
      <div class="head">
        <b>{app.profile?.name ?? 'Cadet'}</b>
        <small>{app.user ? app.user.email : 'Guest profile, saved on this device only'}</small>
      </div>
      <a role="menuitem" href="#/profile">Profile</a>
      {#if configured}<a role="menuitem" href="#/profile/classes">Classes</a>{/if}
      <a role="menuitem" href="#/settings">Settings</a>
      {#if configured}
        <hr />
        {#if !app.user}
          <a role="menuitem" class="strong" href="#/login?mode=up">Create a free account</a>
          <a role="menuitem" href="#/login?mode=in">Sign in</a>
        {:else if confirming}
          <p class="warn">{unsynced() && !navigator.onLine ? 'You are offline and some progress has not uploaded yet. Signing out now loses it.' : 'This device is cleared. Your account keeps your saved progress.'}</p>
          <button role="menuitem" class="danger" onclick={out} disabled={busy}>{#if busy}<span class="spin" aria-hidden="true"></span>{/if}Sign out</button>
          <button role="menuitem" onclick={() => (confirming = false)}>Cancel</button>
        {:else}
          <button role="menuitem" onclick={() => (confirming = true)}>Sign out</button>
        {/if}
      {/if}
    </div>
  {/if}
</div>

<style>
  .pm { position: relative; }
  .who { position: relative; display: grid; place-items: center; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 50%; background: none; cursor: pointer; }
  .who:focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
  .dot { position: absolute; top: 6px; right: 5px; width: 10px; height: 10px; border: 2px solid var(--navy); border-radius: 50%; background: var(--gold); }
  .menu-pop { position: absolute; right: 0; top: calc(100% + 6px); z-index: 50; width: 260px; padding: 6px; border: var(--rule); border-radius: 16px; background: var(--sheet); color: var(--ink); box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25); animation: rise 0.18s var(--ease) both; }
  .head { padding: 10px 12px 8px; }
  .head b { display: block; font-weight: 700; }
  .head small { display: block; color: var(--ink-2); font-size: 0.8125rem; overflow-wrap: anywhere; }
  .menu-pop a, .menu-pop button { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 44px; padding: 0 12px; border: 0; border-radius: 10px; background: none; color: var(--ink); font: 500 0.9375rem var(--body); text-align: left; text-decoration: none; cursor: pointer; }
  .menu-pop a:hover, .menu-pop button:hover, .menu-pop a:focus-visible, .menu-pop button:focus-visible { background: var(--fill); outline: none; }
  .menu-pop .strong { font-weight: 700; color: var(--accent); }
  .menu-pop .danger { color: var(--red); font-weight: 700; }
  .warn { margin: 4px 12px 6px; color: var(--ink-2); font-size: 0.8125rem; }
  hr { margin: 6px 4px; border: 0; border-top: 1px solid var(--line); }
</style>
