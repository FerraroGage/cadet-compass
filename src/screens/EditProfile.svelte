<script lang="ts">
  // Change anything answered during setup, plus display name and avatar.
  import { app, save, hooks, BRANCHES, STATES, type Profile } from '../lib/store.svelte';
  import { GOALS } from '../lib/quiz';
  import { nameProblem } from '../lib/names';
  import Avatar, { AVATARS } from '../lib/Avatar.svelte';

  // Ranks and billets exactly as the Marine Corps JROTC Cadet Handbook lists them (p. 10 to 11).
  const RANKS = ['Cadet Private', 'Cadet Private First Class', 'Cadet Lance Corporal', 'Cadet Corporal', 'Cadet Sergeant', 'Cadet Staff Sergeant', 'Cadet Gunnery Sergeant', 'Cadet First Sergeant', 'Cadet Sergeant Major', 'Cadet Second Lieutenant', 'Cadet First Lieutenant', 'Cadet Captain', 'Cadet Major', 'Cadet Lieutenant Colonel', 'Cadet Colonel'];
  const BILLETS = ['Fire Team Leader', 'Squad Leader', 'Company Clerk', 'Company Guide', 'Company Supply Sergeant', 'Platoon Sergeant', 'Company Gunnery Sergeant', 'Company First Sergeant', 'Battalion Sergeant Major', 'Platoon Commander', 'Company Executive Officer', 'Public Affairs Officer/Historian', 'S-1 Administrative Officer', 'S-3 Operations Officer', 'S-4 Logistics Officer', 'Company Commander', 'Battalion Executive Officer', 'Battalion Commander'];

  let f = $state<Profile>($state.snapshot(app.profile!));
  const problem = $derived(nameProblem(f.name));
  const levels = $derived(['New cadet', ...['I', 'II', 'III', 'IV'].map((n, i) => (f.branch === 'usmc' ? `LE-${n}` : `Year ${i + 1}`))]);
  $effect(() => { if (!levels.includes(f.level)) f.level = levels[0]; });

  // Avatar background presets: the eight avatar colors plus a few more.
  const SWATCHES = ['#16324f', '#0f2339', '#1d5fa8', '#3a3f6b', '#c0392b', '#6b2d5c', '#1f7a4d', '#e8b923', '#f2ebd3', '#2b2b2b'];
  const base = $derived(AVATARS[f.avatar] ?? AVATARS[0]);
  let photoMsg = $state('');
  const setLook = (k: 'bg' | 'fg' | 'ring' | 'photo', v: string | undefined) => (f.look = { ...f.look, [k]: v });

  /** A photo is cut to a centred square and shrunk to 160 px on this device, so only a small JPEG is kept. */
  async function pickPhoto(e: Event) {
    const file = (e.currentTarget as HTMLInputElement).files?.[0];
    photoMsg = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 15e6) { photoMsg = 'Pick an image file under 15 MB.'; return; }
    try {
      const img = await createImageBitmap(file);
      const side = Math.min(img.width, img.height);
      const c = document.createElement('canvas');
      c.width = c.height = 160;
      c.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 160, 160);
      setLook('photo', c.toDataURL('image/jpeg', 0.85));
    } catch {
      photoMsg = 'That image could not be opened. Try a JPEG or PNG.';
    }
  }

  async function submit(e: Event) {
    e.preventDefault();
    if (problem) return;
    await save('profile', { ...f, name: f.name.trim(), unit: f.unit.trim() });
    await hooks.profile();
    void hooks.remind(); // the event date or daily time may have changed
    location.hash = '#/profile';
  }
</script>

<h1>Edit profile</h1>

<form onsubmit={submit}>
  <fieldset class="block">
    <legend><span class="n">1</span><span class="t">Name and avatar</span></legend>
    <div class="in">
      <label class="field"><span class="label">Display name</span>
        <input type="text" bind:value={f.name} maxlength="20" autocomplete="off" aria-invalid={!!problem} aria-describedby="name-help" />
        <span class="help" id="name-help" class:err={!!problem} role={problem ? 'alert' : undefined}>{problem || 'A nickname is fine. Do not use your full name.'}</span>
      </label>
      <div class="preview"><Avatar id={f.avatar} size={80} look={f.look} /><span class="help">Your avatar</span></div>
      <div class="avatars" role="radiogroup" aria-label="Avatar symbol">
        {#each AVATARS as [name], i}
          <button type="button" role="radio" aria-checked={f.avatar === i} aria-label={name} onclick={() => (f.avatar = i)}><Avatar id={i} size={48} look={{ bg: f.look?.bg, fg: f.look?.fg }} /></button>
        {/each}
      </div>
      <p class="label" style="margin: 12px 0 6px">Background</p>
      <div class="swatches" role="radiogroup" aria-label="Avatar background color">
        {#each SWATCHES as c}<button type="button" role="radio" aria-checked={(f.look?.bg ?? base[1]) === c} aria-label="Color {c}" style="background: {c}" onclick={() => setLook('bg', c)}></button>{/each}
      </div>
      <details class="adv">
        <summary>Advanced colors</summary>
        <label class="colorrow"><span>Background</span><input type="color" value={f.look?.bg ?? base[1]} oninput={(e) => setLook('bg', e.currentTarget.value)} /></label>
        <label class="colorrow"><span>Symbol</span><input type="color" value={f.look?.fg ?? base[2]} oninput={(e) => setLook('fg', e.currentTarget.value)} /></label>
        <label class="colorrow"><span>Border</span><input type="checkbox" checked={!!f.look?.ring} onchange={(e) => setLook('ring', e.currentTarget.checked ? '#e8b923' : undefined)} />
          {#if f.look?.ring}<input type="color" value={f.look.ring} oninput={(e) => setLook('ring', e.currentTarget.value)} aria-label="Border color" />{/if}</label>
        <button type="button" class="btn link" onclick={() => (f.look = f.look?.photo ? { photo: f.look.photo } : undefined)}>Reset colors</button>
      </details>
      <p class="label" style="margin: 12px 0 6px">Photo</p>
      <div class="row" style="margin-top: 0">
        <label class="btn" style="position: relative">Choose a photo<input type="file" accept="image/*" onchange={pickPhoto} class="hide" /></label>
        {#if f.look?.photo}<button type="button" class="btn link" onclick={() => setLook('photo', undefined)}>Remove photo</button>{/if}
      </div>
      {#if photoMsg}<p class="err" role="alert">{photoMsg}</p>{/if}
      <p class="help">A photo stays on this device only. Your account and your classmates see the symbol instead.</p>
    </div>
  </fieldset>

  <fieldset class="block">
    <legend><span class="n">2</span><span class="t">Program</span></legend>
    <div class="in cols">
      <label class="field"><span class="label">Branch</span>
        <select bind:value={f.branch}>
          {#each BRANCHES as b}<option value={b.id}>{b.name} JROTC{app.bundle?.facts.some((x) => x.branch.includes(b.id)) ? '' : ' (not published yet)'}</option>{/each}
        </select>
      </label>
      <label class="field"><span class="label">Year in the program</span>
        <select bind:value={f.level}>{#each levels as l}<option>{l}</option>{/each}</select>
      </label>
      {#if f.branch === 'usmc'}
        <label class="field"><span class="label">Rank</span>
          <select bind:value={f.rank}><option>Not sure</option>{#each RANKS as r}<option>{r}</option>{/each}</select>
        </label>
        <label class="field"><span class="label">Billet</span>
          <select bind:value={f.billet}><option>None</option><option>Not sure</option>{#each BILLETS as b}<option>{b}</option>{/each}</select>
        </label>
      {/if}
    </div>
  </fieldset>

  <fieldset class="block">
    <legend><span class="n">3</span><span class="t">Region</span></legend>
    <div class="in cols">
      <label class="field"><span class="label">State or territory</span>
        <select bind:value={f.region}><option value="">Not set</option>{#each STATES as s}<option>{s}</option>{/each}</select>
      </label>
    </div>
  </fieldset>

  <fieldset class="block">
    <legend><span class="n">4</span><span class="t">Goals</span></legend>
    <div class="in cols">
      {#each GOALS as g}
        <label class="opt"><input type="checkbox" value={g.id} bind:group={f.goals} /><span>{g.name}</span></label>
      {/each}
    </div>
  </fieldset>

  <fieldset class="block">
    <legend><span class="n">5</span><span class="t">Daily goal</span></legend>
    <div class="in cols">
      {#each [5, 10, 15, 20] as m}
        <label class="opt"><input type="radio" name="minutes" value={m} bind:group={f.minutes} /><span>{m} minutes <small>{m} items a day</small></span></label>
      {/each}
    </div>
  </fieldset>

  <fieldset class="block">
    <legend id="event"><span class="n">6</span><span class="t">Inspection, board or competition</span></legend>
    <div class="in cols">
      <label class="field"><span class="label">Event</span>
        <select bind:value={f.eventType}><option value="">None</option><option>Inspection</option><option>Promotion board</option><option>Competition</option></select>
      </label>
      <label class="field"><span class="label">Date</span><input type="date" bind:value={f.eventDate} /></label>
      <p class="help">In the last two weeks, your study path puts this event's subjects first.</p>
    </div>
  </fieldset>

  <div class="row">
    <button class="btn primary" type="submit" disabled={!!problem}>Save profile</button>
    <a class="btn" href="#/profile">Cancel</a>
  </div>
</form>

<style>
  .preview { display: flex; align-items: center; gap: 12px; margin: 12px 0; }
  .swatches { display: flex; flex-wrap: wrap; gap: 8px; }
  .swatches button { width: 44px; height: 44px; border: 2px solid var(--line); border-radius: 50%; cursor: pointer; }
  .swatches button[aria-checked='true'] { outline: 3px solid var(--accent); outline-offset: 2px; }
  .adv { margin-top: 12px; }
  .adv summary { min-height: 44px; display: flex; align-items: center; cursor: pointer; font-weight: 600; }
  .colorrow { display: flex; align-items: center; gap: 12px; min-height: 48px; }
  .colorrow span { min-width: 6rem; }
  .colorrow input[type='color'] { width: 56px; height: 40px; padding: 0; border: 2px solid var(--line); border-radius: 10px; background: none; }
  .colorrow input[type='checkbox'] { width: 22px; height: 22px; }
  .hide { position: absolute; width: 1px; height: 1px; opacity: 0; }
</style>
