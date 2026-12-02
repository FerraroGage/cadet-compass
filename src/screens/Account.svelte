<script lang="ts">
  // The sign-in and create-account form: Google first, then email. Used by the sign-in page and the last onboarding step.
  import { app, save } from '../lib/store.svelte';
  import { configured, signUp, signIn, signOut, google, googleOn } from '../lib/backend';
  import GoogleButton from '../lib/GoogleButton.svelte';

  // `agreed`: the Terms box on the screen that hosts this form. An account is never made without it.
  let { agreed = true, mode = $bindable('up'), switchable = true }: { agreed?: boolean; mode?: 'up' | 'in'; switchable?: boolean } = $props();
  let email = $state('');
  let password = $state('');
  let month = $state('');
  let year = $state('');
  let msg = $state('');
  let busy = $state(false);
  let withGoogleOn = $state(false);
  if (configured) void googleOn().then((on) => (withGoogleOn = on));
  $effect(() => { if (app.ageBlocked) mode = 'in'; });

  const now = new Date();
  const YEARS = Array.from({ length: 80 }, (_, i) => now.getFullYear() - 5 - i);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  // The birth month is used once, here, to check the age. It is not saved or sent anywhere.
  const oldEnough = () => (now.getFullYear() - Number(year)) * 12 + now.getMonth() - Number(month) > 13 * 12;
  const dated = $derived(month !== '' && year !== '');
  const up = $derived(mode === 'up');

  async function ageOk() {
    if (oldEnough()) { await save('ageOk', true); return true; }
    await save('ageBlocked', true);
    mode = 'in';
    return false;
  }
  async function submit(e: Event) {
    e.preventDefault();
    msg = '';
    busy = true;
    if (!up) msg = await signIn(email, password);
    else if (await ageOk()) {
      const r = await signUp(email, password);
      msg = r.error || (r.confirm ? 'Check your email and open the link we sent to confirm your address. Then sign in here.' : '');
      if (r.confirm) mode = 'in';
    }
    busy = false;
  }
  async function withGoogle() {
    // Google opens straight away. A new account is asked its age when it comes back (see answerAge in backend.ts).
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
    {#if app.ageBlocked}
      <p class="notice">You need to be 13 or older to make an account. You can keep studying as a guest, and your progress stays on this device.</p>
    {/if}

    {#if withGoogleOn}
      <GoogleButton label="Continue with Google" disabled={busy} onclick={withGoogle} />
      <p class="or"><span>or</span></p>
    {/if}

    <form onsubmit={submit}>
      <label class="field"><span class="label">Email</span>
        <input type="email" bind:value={email} required autocomplete="email" maxlength="254" />
      </label>
      <label class="field"><span class="label">Password{up ? ' (8 characters or more)' : ''}</span>
        <input type="password" bind:value={password} required minlength={up ? 8 : 1} maxlength="72" autocomplete={up ? 'new-password' : 'current-password'} />
      </label>
      {#if up}
        <fieldset>
          <legend class="label">Your birth month and year. Used once to check you are 13 or older, then forgotten.</legend>
          <div class="dob">
            <select bind:value={month} required aria-label="Birth month"><option value="" disabled>Month</option>{#each MONTHS as m, i}<option value={String(i)}>{m}</option>{/each}</select>
            <select bind:value={year} required aria-label="Birth year"><option value="" disabled>Year</option>{#each YEARS as y}<option>{y}</option>{/each}</select>
          </div>
        </fieldset>
      {/if}
      {#if msg}<p class="err" role="alert">{msg}</p>{/if}
      {#if up && !agreed}<p class="help">Tick the box above to agree to the Terms first.</p>{/if}
      <button class="btn primary wide" type="submit" disabled={busy || (up && (!agreed || !dated))}>{#if busy}<span class="spin" aria-hidden="true"></span>{/if}{up ? 'Create account' : 'Sign in'}</button>
    </form>

    {#if switchable && !app.ageBlocked}
      <p class="flip">{up ? 'Already have an account?' : 'New to Cadet Compass?'} <button class="textlink" type="button" onclick={flip}>{up ? 'Sign in' : 'Create an account'}</button></p>
    {/if}
  </div>
{/if}

<style>
  .auth { display: grid; gap: 14px; margin-top: 16px; }
  .auth form { display: grid; gap: 12px; }
  .auth .field { margin: 0; }
  fieldset { border: 0; padding: 0; margin: 0; display: grid; gap: 6px; }
  .dob { display: grid; grid-template-columns: 1.4fr 1fr; gap: 8px; }
  .or { display: flex; align-items: center; gap: 12px; margin: 2px 0; color: var(--ink-2); font-size: 0.875rem; }
  .or::before, .or::after { content: ''; flex: 1; height: 1px; background: var(--line); }
  .err, .help, .notice { margin: 0; }
  .flip { margin: 4px 0 0; text-align: center; color: var(--ink-2); }
  .textlink { border: 0; background: none; padding: 0 2px; min-height: 44px; color: var(--accent); font: 600 1rem var(--body); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
</style>
