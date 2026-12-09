<script lang="ts">
  import Icon from '../lib/Icon.svelte';
  import { app, save, wipeLocal, fmtDate, setHidden } from '../lib/store.svelte';
  import { deleteAccount } from '../lib/backend';
  import { TERMS } from '../legal/terms';
  import { PRIVACY } from '../legal/privacy';
  import Doc from './Doc.svelte';
  import { installed, platform, inApk } from '../lib/apk';
  import InstallGuide from '../lib/InstallGuide.svelte';
  import Update from '../lib/Update.svelte';
  import { checkForUpdate, installedVersion, type Release } from '../lib/update';
  import { askPermission, permission, type Permission } from '../lib/reminders';

  let { page }: { page: string } = $props();
  const b = app.bundle!;
  const seen = app.seenVersion;
  $effect(() => { if (page === 'changes' && app.seenVersion < b.version) save('seenVersion', b.version); });

  // Seven quick taps on the version line switch developer mode on or off.
  let taps = 0, tapTimer: ReturnType<typeof setTimeout>;
  let devMsg = $state('');
  function tapVersion() {
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => (taps = 0), 2000);
    if (++taps < 7) return;
    taps = 0;
    devMsg = app.dev ? 'Dev mode off' : 'Dev mode on';
    save('dev', !app.dev);
  }
  // Android app only: ask GitHub for a newer release when the cadet taps Check.
  let update = $state<Release | null>(null), checking = $state(false), checked = $state('');
  async function check() {
    checking = true; checked = '';
    try { update = await checkForUpdate(); if (!update) checked = 'You have the latest version.'; }
    catch { checked = 'Could not reach GitHub. Check your connection and try again.'; }
    checking = false;
  }
  // Study reminders: switching on asks the device for permission first, and stays off without it.
  let allowed = $state<Permission | null>(null);
  $effect(() => { if (!page) permission().then((p) => (allowed = p)).catch(() => (allowed = 'unsupported')); });
  let remindMsg = $state('');
  async function setReminder(on: boolean, el?: HTMLInputElement) {
    remindMsg = '';
    if (on) {
      allowed = await askPermission().catch(() => 'unsupported' as const);
      if (allowed !== 'granted') {
        if (el) el.checked = false;
        remindMsg = allowed === 'unsupported' ? 'This browser cannot show notifications.' : 'Notifications are blocked for Cadet Compass. Allow them in your phone or browser settings, then switch this on again.';
        return;
      }
    }
    await save('reminder', { ...app.reminder, on });
  }
  let failed = $state('');
  async function wipe() {
    if (app.user) {
      if (!confirm('Delete your account? This removes your sign-in, profile, progress and XP from our server and from this device. It cannot be undone.')) return;
      failed = await deleteAccount();
    } else if (confirm('Delete your profile, progress and test results from this device? This cannot be undone.')) await wipeLocal();
  }
  async function replay() {
    await save('step', 'branch');
    await save('onboarded', false);
    location.hash = '';
  }
  const PAGES = [
    ['changes', 'What changed', `Content version ${b.version}, ${fmtDate(b.date)}`, 'news'],
    ['about', 'About', 'What this app is and is not', 'info'],
    ['legal', 'Legal and credits', 'Disclaimer, fonts, software, sources', 'letters'],
    ['terms', 'Terms of Service', TERMS[0].date, 'regulations'],
    ['privacy', 'Privacy Policy', PRIVACY[0].date, 'lock'],
  ];
  const CREDITS = [
    ['Poppins (typeface)', 'Indian Type Foundry, Jonny Pinhorn', 'SIL Open Font License 1.1'],
    ['Fontsource (font packaging)', 'Fontsource contributors', 'MIT'],
    ['Svelte', 'Svelte contributors', 'MIT'],
    ['Vite and vite-plugin-pwa', 'Vite and Vite PWA contributors', 'MIT'],
    ['Workbox', 'Google', 'MIT'],
    ['Dexie.js', 'David Fahlander', 'Apache 2.0'],
    ['Supabase client (accounts and sync)', 'Supabase', 'MIT'],
    ['Settings gear icon (Feather)', 'Cole Bemis', 'MIT'],
    ['Service and cadet insignia', 'U.S. Government works and Wikimedia Commons contributors (Aranace, Ipankonin and others)', 'Public domain'],
    ['Space Force enlisted insignia', 'Areoseph, Wikimedia Commons; resized', 'CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)'],
    ['Cadet enlisted insignia, PFC to Sergeant', 'Cdjp1, Wikimedia Commons; recolored to black', 'CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)'],
    ['Navy officer insignia', 'Officer781, Wikimedia Commons; resized', 'CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)'],
    ['Roboto font, in the Google sign-in button', 'Christian Robertson, Google Fonts (via Fontsource)', 'SIL Open Font License 1.1'],
    ['Google "G" logo, in the Google sign-in button', 'Google LLC, shown as its sign-in branding guidelines require', 'Trademark of Google LLC'],
    ['Logo, app icon and avatars', 'Made for this app', 'Original work'],
  ];
  const sources = [...new Map(b.facts.map((f) => [f.source.url, f])).values()];
</script>

{#if page === 'changes'}
  <h1>What changed</h1>
  <p class="label">You have content version {b.version}, dated {fmtDate(b.date)}</p>
  {#each b.changelog as c}
    <h2>Version {c.version}, {fmtDate(c.date)} {#if c.version > seen}<span class="tag">New</span>{/if}</h2>
    <ul>{#each c.changes as line}<li>{line}</li>{/each}</ul>
  {/each}
{:else if page === 'about'}
  <h1>About</h1>
  <p>Cadet Compass is a study aid for Junior ROTC cadets. It covers ranks, ribbons, chain of command, uniform, drill, general knowledge and program rules, and it tests what you know so you can train what you do not.</p>
  <p>The name: a compass gives you a bearing. The app does the same for what to study next.</p>
  <p class="notice"><strong>Unofficial.</strong> This app is not affiliated with or endorsed by the Department of Defense (Department of War), any military service or any JROTC program. See <a href="#/settings/legal">Legal and credits</a>.</p>
  <h2>How the content is kept honest</h2>
  <ol>
    <li>Every fact names the publication it came from, the edition, and the date it was last checked.</li>
    <li>A fact that could not be checked is marked "Not verified" and is never used in a quiz.</li>
    <li>Names of office holders are rechecked on a schedule. One that is more than 30 days past its check is flagged and left out of quizzes.</li>
    <li>Your instructor and your unit's orders always outrank this app.</li>
  </ol>
  <h2>Contact</h2>
  <p>Gage A. Pierce, Kellogg, Idaho. Report an error or ask a question: <a href="mailto:piercegage19@gmail.com">piercegage19@gmail.com</a></p>
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <p class="label" onclick={tapVersion}>App version {__APP_VERSION__} / content version {b.version}</p>
  {#if devMsg}<p class="help" role="status">{devMsg}</p>{/if}
{:else if page === 'legal'}
  <h1>Legal and credits</h1>
  <p>Cadet Compass is an unofficial study aid. It is not affiliated with, sponsored by or endorsed by the Department of Defense (Department of War), any military service or any JROTC program.</p>
  <p>The developer does not own or claim ownership of any service name, mark or insignia. All such names belong to their owners and appear here only to identify the subject. The Marine Corps emblem (eagle, globe and anchor) appears only in ribbon devices and in the Sergeant Major of the Marine Corps rank insignia, to show how they look. It is a trademark of the U.S. Marine Corps and is used without its endorsement. Other service symbols, such as the Space Force delta and the Coast Guard shield, appear only where they are part of a rank insignia. No service seal or logo is used on its own.</p>
  <p><a href="#/settings/terms">Terms of Service</a> / <a href="#/settings/privacy">Privacy Policy</a></p>
  <h2>Fonts, software and images</h2>
  <table>
    <thead><tr><th scope="col">Resource</th><th scope="col">Author</th><th scope="col">License</th></tr></thead>
    <tbody>{#each CREDITS as [what, who, lic]}<tr><td>{what}</td><td>{who}</td><td>{lic}</td></tr>{/each}</tbody>
  </table>
  <p class="help">Uniform photographs are U.S. Government works. Each rank picture's source file is listed in the project's public repository.</p>
  <h2>Publications the content is based on</h2>
  <table>
    <thead><tr><th scope="col">Publication</th><th scope="col">Publisher</th><th scope="col">Edition</th></tr></thead>
    <tbody>
      {#each sources as f}
        <tr><td><a href={f.source.url} target="_blank" rel="noopener noreferrer">{f.source.title}</a></td><td>{f.source.publisher}</td><td>{f.edition}</td></tr>
      {/each}
    </tbody>
  </table>
  <p class="help">Works of the United States Government are in the public domain. The facts are restated in our own words, except lists that must be learned word for word.</p>
{:else if page === 'terms'}
  <h1>Terms of Service</h1>
  {#if app.terms}<p class="label">You agreed to the {app.terms.version} version on {fmtDate(app.terms.acceptedOn)}</p>{/if}
  {#each TERMS as doc, i}<Doc title={i ? 'Earlier version' : 'Current version'} {doc} />{/each}
{:else if page === 'privacy'}
  <h1>Privacy Policy</h1>
  {#each PRIVACY as doc, i}<Doc title={i ? 'Earlier version' : 'Current version'} {doc} />{/each}
{:else}
  <h1>Settings</h1>
  <ul class="menu">
    {#each PAGES as [id, name, note, icon]}
      <li><a href="#/settings/{id}"><span class="ic"><Icon name={icon} size={20} /></span><span><b>{name}</b><small>{note}</small></span></a></li>
    {/each}
    {#if app.dev}<li><a href="#/dev"><span class="ic"><Icon name="sliders" size={20} /></span><span><b>Dev tools</b><small>Developer mode is on.</small></span></a></li>{/if}
  </ul>
  <h2>Hidden questions</h2>
  {#if app.hidden.length}
    {@const items = b.facts.filter((f) => app.hidden.includes(f.id))}
    <p>{items.length} {items.length === 1 ? 'item is' : 'items are'} left out of quizzes, cards and games because you marked them as not in your program.</p>
    <details class="fold">
      <summary>Show the list<span class="label">{items.length}</span></summary>
      <ul class="hiddenlist">
        {#each items as f (f.id)}
          <li><span>{f.text}</span><button class="btn link" onclick={() => setHidden([f.id], false)}>Turn back on</button></li>
        {/each}
      </ul>
    </details>
    <div class="row" style="margin-top: 8px"><button class="btn" onclick={() => setHidden(app.hidden, false)}>Turn all back on</button></div>
  {:else}
    <p class="help">Nothing hidden. If your program does not use something, such as a uniform you do not wear, tap "Not in my program" on the question, or switch items off in Learn.</p>
  {/if}

  <h2>Appearance</h2>
  <label class="field"><span class="label">Light or dark</span>
    <select value={app.theme} onchange={(e) => save('theme', (e.currentTarget as HTMLSelectElement).value as 'light' | 'dark' | 'system')}>
      <option value="light">Light</option><option value="dark">Dark</option><option value="system">Match my device</option>
    </select>
  </label>
  <label class="field"><span class="label">Uniform names</span>
    <select value={app.wording} onchange={(e) => save('wording', (e.currentTarget as HTMLSelectElement).value as 'simple' | 'official')}>
      <option value="simple">Everyday (Dress Blue Deltas, Cammies)</option><option value="official">Official (Blue Dress "Delta", Utility)</option>
    </select>
  </label>
  <label class="field"><span class="label">Uniform diagrams show</span>
    <select value={app.cut} onchange={(e) => save('cut', (e.currentTarget as HTMLSelectElement).value as 'male' | 'female')}>
      <option value="male">Male uniforms</option><option value="female">Female uniforms</option>
    </select>
  </label>
  <label class="field"><span class="label">Measurements in the uniform tools</span>
    <select value={app.units} onchange={(e) => save('units', (e.currentTarget as HTMLSelectElement).value as 'in' | 'cm')}>
      <option value="in">Inches</option><option value="cm">Centimeters</option>
    </select>
  </label>

  <h2>Study reminders</h2>
  <label class="opt">
    <input type="checkbox" checked={app.reminder.on} onchange={(e) => setReminder(e.currentTarget.checked, e.currentTarget)} />
    <span>Remind me to study every day<small>Skipped on days you have already reached your goal.</small></span>
  </label>
  <label class="field" style="margin-top: 8px"><span class="label">Time</span>
    <input type="time" value={app.reminder.time} disabled={!app.reminder.on} onchange={(e) => { const time = e.currentTarget.value; if (time) save('reminder', { ...app.reminder, time }); }} />
  </label>
  {#if remindMsg}<p class="err" role="alert">{remindMsg}</p>
  {:else if app.reminder.on && allowed && allowed !== 'granted'}<p class="err" role="alert">Reminders are on, but notifications are blocked for Cadet Compass. Allow them in your phone or browser settings.</p>{/if}
  {#if !inApk()}<p class="help">On the website, reminders show while Cadet Compass is open, and sometimes in the background if you installed it from Chrome. The Android app reminds you on time even when it is closed.</p>{/if}

  {#if inApk()}
    <h2>App updates</h2>
    {#await installedVersion() then v}<p class="help">You have version {v}.</p>{/await}
    {#if update}<Update release={update} />
    {:else}
      {#if checked}<p role="status">{checked}</p>{/if}
      <button class="btn" disabled={checking} onclick={check}>{checking ? 'Checking…' : 'Check for updates'}</button>
    {/if}
  {/if}

  {#if !installed()}
    <h2>Install the app</h2>
    <p>On Android, Cadet Compass is an app you download. On iPhone and iPad, you add this website to your home screen. Either way it opens from its own icon.</p>
    <details class="fold" open={platform() === 'android'}><summary>Android phone or tablet</summary><div class="foldin"><InstallGuide os="android" /></div></details>
    <details class="fold" open={platform() === 'ios'}><summary>iPhone or iPad</summary><div class="foldin"><InstallGuide os="ios" /></div></details>
    {#if app.apkSkip}<button class="btn" style="margin-top: 8px" onclick={() => save('apkSkip', false)}>Show the install offer again</button>{/if}
  {/if}

  <h2>Your answers</h2>
  <p>Change your branch, region, goals or daily time, or go through setup again from the start. Your progress and XP are kept.</p>
  <div class="row" style="margin-top: 8px">
    <a class="btn" href="#/profile/edit">Change my answers</a>
    <button class="btn" onclick={replay}>Replay setup</button>
  </div>
  <h2>{app.user ? 'Delete my account' : 'Delete my data'}</h2>
  {#if app.user}
    <p>Removes your account ({app.user.email}) and everything stored with it on our server: profile, progress and XP. This device is cleared too. It cannot be undone.</p>
  {:else}
    <p>Removes your profile, progress, test results and the stored content from this device. As a guest nothing is kept anywhere else, so this removes everything.</p>
  {/if}
  {#if failed}<p class="err" role="alert">The account could not be deleted: {failed}</p>{/if}
  <button class="btn danger" onclick={wipe}>{app.user ? 'Delete my account' : 'Delete my data'}</button>
{/if}

{#if page}
  <div class="row"><a class="btn" href={app.onboarded ? '#/settings' : '#/'}>Back</a></div>
{/if}

<style>
  .foldin { padding: 0 16px 16px; }
</style>
