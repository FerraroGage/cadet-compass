<script lang="ts">
  // Shown once, right after a new account signs in with Google: accounts are for 13 and older, so this is asked
  // before anything is saved to the account. The answer is used here and not kept.
  import { app, save, today } from '../lib/store.svelte';
  import { answerAge, signOut } from '../lib/backend';
  import { TERMS } from '../legal/terms';

  let month = $state('');
  let year = $state('');
  let agreed = $state(!!app.terms);
  let busy = $state(false);
  const now = new Date();
  const YEARS = Array.from({ length: 80 }, (_, i) => now.getFullYear() - 5 - i);
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

  async function go(e: Event) {
    e.preventDefault();
    busy = true;
    const old = (now.getFullYear() - Number(year)) * 12 + now.getMonth() - Number(month) > 13 * 12;
    if (old && !app.terms) await save('terms', { version: TERMS[0].version, acceptedOn: today() });
    await answerAge(old);
    busy = false;
  }
</script>

<div class="page">
  <div class="logo"><img class="logo-light" src="./icons/logo.svg" alt="Cadet Compass" width="176" height="48" /><img class="logo-dark" src="./icons/logo-dark.svg" alt="" width="176" height="48" /></div>
  <form class="card" onsubmit={go}>
    <h1>One quick question</h1>
    <p>Accounts are for cadets 13 and older. Pick your birth month and year to finish making yours. It is used once, here, and not saved.</p>
    <div class="dob">
      <select bind:value={month} required aria-label="Birth month"><option value="" disabled>Month</option>{#each MONTHS as m, i}<option value={String(i)}>{m}</option>{/each}</select>
      <select bind:value={year} required aria-label="Birth year"><option value="" disabled>Year</option>{#each YEARS as y}<option>{y}</option>{/each}</select>
    </div>
    {#if !app.terms}
      <label class="opt">
        <input type="checkbox" bind:checked={agreed} />
        <span>I agree to the <a href="#/settings/terms">Terms of Service</a> and <a href="#/settings/privacy">Privacy Policy</a>.</span>
      </label>
    {/if}
    <button class="btn primary wide" type="submit" disabled={busy || !month || !year || !agreed}>Continue</button>
    <button class="btn link wide" type="button" onclick={() => signOut()} disabled={busy}>Cancel and sign out</button>
  </form>
</div>

<style>
  .page { max-width: 420px; margin: 0 auto; padding: 24px 16px 40px; }
  .logo { width: max-content; margin: 8px auto 20px; }
  .card { display: grid; gap: 14px; border: var(--rule); border-radius: 20px; background: var(--sheet); padding: 24px 20px; }
  .card h1, .card p { margin: 0; }
  .dob { display: grid; grid-template-columns: 1.4fr 1fr; gap: 8px; }
</style>
