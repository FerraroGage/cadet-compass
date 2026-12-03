<script lang="ts">
  // The sign-in page: its own screen, like most apps, reachable before setup too. `next` is where to go afterward.
  import { app, save, today } from '../lib/store.svelte';
  import { TERMS } from '../legal/terms';
  import { configured } from '../lib/backend';
  import Account from './Account.svelte';

  let { params }: { params: URLSearchParams } = $props();
  // svelte-ignore state_referenced_locally (the screen is rebuilt whenever the address changes)
  let mode = $state<'up' | 'in'>(params.get('mode') === 'up' ? 'up' : 'in');
  // Only paths inside the app, so a link cannot send someone elsewhere after signing in.
  // svelte-ignore state_referenced_locally
  const next = /^\/[a-z/]*$/.test(params.get('next') ?? '') ? '#' + params.get('next') : '#/profile';
  // Someone who has not agreed yet ticks the 13+ and Terms box here, before Google or email; everyone else already has.
  const needBox = !app.terms;
  let agreed = $state(!needBox);
  // Saved as soon as it is ticked: Google sign-in leaves the page and comes back.
  $effect(() => { if (agreed && !app.terms) void save('terms', { version: TERMS[0].version, acceptedOn: today() }); });
  const leave = () => (location.hash = app.onboarded ? next : '#/');

  // Signed in: back to where they came from, or on to setup for a new account.
  $effect(() => { if (app.user) location.hash = app.onboarded ? next : '#/'; });
</script>

<div class="page">
  <a class="logo" href={app.onboarded ? '#/hub' : '#/'} aria-label="Cadet Compass">
    <img class="logo-light" src="./icons/logo.svg" alt="" width="176" height="48" /><img class="logo-dark" src="./icons/logo-dark.svg" alt="" width="176" height="48" />
  </a>
  <div class="card">
    <h1>{mode === 'up' ? 'Create your account' : 'Sign in'}</h1>
    <p class="label">{mode === 'up' ? 'Free. Keeps your progress if you change phones, and lets you join a class.' : 'Welcome back. Your progress picks up where you left it.'}</p>

      {#if needBox && configured}
        <label class="opt">
          <input type="checkbox" bind:checked={agreed} />
          <span>I am 13 or older and I agree to the <a href="#/settings/terms">Terms of Service</a> and <a href="#/settings/privacy">Privacy Policy</a>.</span>
        </label>
      {/if}
      <Account bind:mode {agreed} />
  </div>

  <button class="guest" type="button" onclick={leave}>{app.onboarded ? 'Not now' : 'Continue as a guest'}</button>
  <p class="help foot">A guest profile keeps everything on this device. You can make an account later and nothing is lost.</p>
</div>

<style>
  .page { max-width: 420px; margin: 0 auto; padding: 24px 16px 40px; }
  .logo { display: block; width: max-content; margin: 8px auto 20px; }
  .card { border: var(--rule); border-radius: 20px; background: var(--sheet); padding: 24px 20px; }
  .card h1 { margin: 0; }
  .card > .label { margin: 4px 0 0; }
  .card .opt { margin-top: 16px; }
  .guest { display: block; width: 100%; min-height: 48px; margin-top: 16px; border: 0; border-radius: 14px; background: none; color: var(--ink); font: 600 1rem var(--body); cursor: pointer; }
  .guest:hover { background: var(--fill); }
  .foot { text-align: center; margin: 4px 0 0; }
</style>
