<script lang="ts">
  // The sign-in and create-account form: Google first, then email. Used by the sign-in page and the last onboarding step.
  import { app } from '../lib/store.svelte';
  import { configured, signUp, signIn, signOut, google, googleOn } from '../lib/backend';
  import GoogleButton from '../lib/GoogleButton.svelte';

  // `agreed`: the "I am 13 or older and agree to the Terms" box on the screen that hosts this form.
  // No account is made, by email or Google, until it is ticked.
  let { agreed = true, mode = $bindable('up'), switchable = true }: { agreed?: boolean; mode?: 'up' | 'in'; switchable?: boolean } = $props();
  let email = $state('');
  let password = $state('');
  let msg = $state('');
  let busy = $state(false);
  let withGoogleOn = $state(false);
  if (configured) void googleOn().then((on) => (withGoogleOn = on));

  const up = $derived(mode === 'up');

  async function submit(e: Event) {
    e.preventDefault();
    msg = '';
    busy = true;
    if (!up) msg = await signIn(email, password);
    else {
      const r = await signUp(email, password);
      msg = r.error || (r.confirm ? 'Check your email and open the link we sent to confirm your address. Then sign in here.' : '');
      if (r.confirm) mode = 'in';
    }
    busy = false;
  }
  async function withGoogle() {
    msg = await google();
  }
  function flip() { mode = up ? 'in' : 'up'; msg = ''; }
</script>

{#if !configured}
  <p class="notice">Accounts are not turned on in this copy of the app yet. Your progress is saved on this device.</p>
{:else if app.user}
  <p class="notice" role="status">Signed in as <strong>{app.user.email}</strong>. Your progress is saved to your account.</p>
  <button class="textlink" type="button" onclick={() => signOut()}>Sign out</button>
{:else}
  <div class="auth">
    {#if withGoogleOn}
      <GoogleButton label="Continue with Google" disabled={busy || !agreed} onclick={withGoogle} />
      <p class="or"><span>or</span></p>
    {/if}

    <form onsubmit={submit}>
      <label class="field"><span class="label">Email</span>
        <input type="email" bind:value={email} required autocomplete="email" maxlength="254" />
      </label>
      <label class="field"><span class="label">Password{up ? ' (8 characters or more)' : ''}</span>
        <input type="password" bind:value={password} required minlength={up ? 8 : 1} maxlength="72" autocomplete={up ? 'new-password' : 'current-password'} />
      </label>
      {#if msg}<p class="err" role="alert">{msg}</p>{/if}
      {#if !agreed}<p class="help">{up ? 'Tick the box above first.' : 'Tick the box above to continue with Google. Email sign-in works without it.'}</p>{/if}
      <button class="btn primary wide" type="submit" disabled={busy || (up && !agreed)}>{#if busy}<span class="spin" aria-hidden="true"></span>{/if}{up ? 'Create account' : 'Sign in'}</button>
    </form>

    {#if switchable}
      <p class="flip">{up ? 'Already have an account?' : 'New to Cadet Compass?'} <button class="textlink" type="button" onclick={flip}>{up ? 'Sign in' : 'Create an account'}</button></p>
    {/if}
  </div>
{/if}

<style>
  .auth { display: grid; gap: 14px; margin-top: 16px; }
  .auth form { display: grid; gap: 12px; }
  .auth .field { margin: 0; }
  .or { display: flex; align-items: center; gap: 12px; margin: 2px 0; color: var(--ink-2); font-size: 0.875rem; }
  .or::before, .or::after { content: ''; flex: 1; height: 1px; background: var(--line); }
  .err, .help, .notice { margin: 0; }
  .flip { margin: 4px 0 0; text-align: center; color: var(--ink-2); }
  .textlink { border: 0; background: none; padding: 0 2px; min-height: 44px; color: var(--accent); font: 600 1rem var(--body); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
</style>
