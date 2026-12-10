<script lang="ts">
  import { tick } from 'svelte';
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';
  import { app, boot, xpTotal, streak, hooks } from './lib/store.svelte';
  import { refreshReminders } from './lib/remind';
  import { initBackend } from './lib/backend';
  import Onboarding from './screens/Onboarding.svelte';
  import Session from './screens/Session.svelte';
  import Search from './screens/Search.svelte';
  import Hub from './screens/Hub.svelte';
  import Cards from './screens/Cards.svelte';
  import Placement from './screens/Placement.svelte';
  import Settings from './screens/Settings.svelte';
  import ContentUpdate from './lib/ContentUpdate.svelte';
  import Train from './screens/Train.svelte';
  import Quiz from './screens/Quiz.svelte';
  import Guide from './screens/Guide.svelte';
  import RankStudy from './screens/RankStudy.svelte';
  import Order from './screens/Order.svelte';
  import Board from './screens/Board.svelte';
  import Profile from './screens/Profile.svelte';
  import EditProfile from './screens/EditProfile.svelte';
  import Classes from './screens/Classes.svelte';
  import Login from './screens/Login.svelte';
  import ProfileMenu from './lib/ProfileMenu.svelte';
  import ApkPrompt from './lib/ApkPrompt.svelte';
  import UpdatePrompt from './lib/UpdatePrompt.svelte';
  import { inApk } from './lib/apk';
  import { leave } from './lib/run';
  import LevelBadge from './lib/LevelBadge.svelte';
  import { badgeText } from './lib/levelBadge';
  import Learn from './screens/Learn.svelte';
  import Speed from './screens/Speed.svelte';
  import Match from './screens/Match.svelte';
  import UniformGuide from './screens/UniformGuide.svelte';
  import RackBuilder from './screens/RackBuilder.svelte';
  import Checklist from './screens/Checklist.svelte';
  import Sizing from './screens/Sizing.svelte';
  import Drill from './screens/Drill.svelte';
  import Teach from './screens/Teach.svelte';
  import Tools from './screens/Tools.svelte';
  import Radio from './screens/Radio.svelte';
  import GigLine from './screens/GigLine.svelte';
  import Dev from './screens/Dev.svelte';

  // The XP number counts up to its new value instead of jumping.
  const xpShown = new Tween(0, { duration: 700, easing: cubicOut });
  $effect(() => { xpShown.target = xpTotal(); });
  let hash = $state(location.hash.slice(2));
  $effect(() => {
    // Screens cross-fade where the browser supports view transitions; elsewhere they just change.
    const onHash = () => {
      // Leaving a quiz in progress asks first; staying puts the address back without a new history step.
      if (leave.msg && !confirm(leave.msg)) { history.replaceState(null, '', '#/' + hash); return; }
      leave.msg = '';
      const go = () => { hash = location.hash.slice(2); scrollTo(0, 0); return tick(); };
      if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(go);
      else go();
    };
    addEventListener('hashchange', onHash);
    return () => removeEventListener('hashchange', onHash);
  });
  // The Android back gesture (MainActivity asks this). True when the app went back a step;
  // false on Home or the first setup screen, and then Android puts the app away.
  const w = window as unknown as { cadetBack: () => boolean; cadetSetupBack?: () => boolean };
  w.cadetBack = () => {
    if (w.cadetSetupBack) return w.cadetSetupBack();
    if (section === 'hub') return false;
    if (history.length > 1) history.back();
    else location.hash = '#/hub';
    return true;
  };
  // Reminders are rebuilt on every launch and whenever the daily goal is met.
  boot().then(initBackend).then(() => { hooks.remind = refreshReminders; return refreshReminders(); });

  // The loading screen lives in index.html so it shows before this script loads. It fades as soon as the app is ready,
  // with a short floor so a fast load does not just flash it.
  $effect(() => {
    if (!app.ready) return;
    const id = setTimeout(() => document.getElementById('splash')?.classList.add('out'), Math.max(0, 400 - performance.now()));
    return () => clearTimeout(id);
  });
  $effect(() => { document.documentElement.dataset.branch = app.profile?.branch || ''; });
  $effect(() => { document.documentElement.dataset.theme = app.theme; });
  // One +XP toast at a time; each stays for its animation, then the next one shows.
  $effect(() => {
    if (!app.toasts.length) return;
    const id = setTimeout(() => app.toasts.shift(), 1800);
    return () => clearTimeout(id);
  });

  const parts = $derived(hash.split('?')[0].split('/'));
  const params = $derived(new URLSearchParams(hash.split('?')[1] ?? ''));
  const section = $derived(parts[0] || 'hub');
  // The legal pages can be read before agreeing to anything.
  const readingLegal = $derived(section === 'settings' && ['terms', 'privacy', 'legal', 'about'].includes(parts[1]));
  const usable = $derived(app.ready && !app.error);
  const inApp = $derived(usable && app.onboarded && !!app.profile);
  // Bottom bar icons, drawn for this app on a 24 unit grid.
  const NAV = [
    ['hub', 'Home', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
    ['learn', 'Learn', 'M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z'],
    ['train', 'Play', 'M13 2 4 14h7l-1 8 9-12h-7z'],
    ['tools', 'Tools', 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5z'],
    ['profile', 'Profile', 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0'],
  ];
  // Cards and the Study Guide belong to Learn; the placement test to Play.
  // Settings opens from the profile menu, so it lights up Profile.
  const navSection = $derived(section === 'session' ? 'hub' : ['cards', 'guide', 'ranks', 'search', 'drill'].includes(section) ? 'learn' : section === 'test' ? 'train' : section === 'settings' || section === 'teach' ? 'profile' : section);
  // Any other address is a wrong or old link: say so instead of quietly showing Home.
  const SECTIONS = ['hub', 'session', 'search', 'drill', 'teach', 'learn', 'cards', 'test', 'tools', 'ranks', 'guide', 'train', 'profile', 'settings'];
  const known = $derived(SECTIONS.includes(section) || (section === 'dev' && app.dev));
  // The pill under the active tab: its leading edge moves first and the other catches up, so it stretches as it travels.
  const navAt = $derived(NAV.findIndex(([id]) => id === navSection));
  let navDir = $state('fwd'), navWas = 0;
  $effect.pre(() => { if (navAt >= 0) { if (navAt !== navWas) navDir = navAt > navWas ? 'fwd' : 'back'; navWas = navAt; } });
</script>

{#if usable && section === 'login'}
  <Login {params} />
{:else if usable && !inApp && !readingLegal}
  <Onboarding />
{:else}
  <header class="band">
    <div>
      <a class="brand" href="#/hub" aria-label="Cadet Compass home"><img class="logo-light" src="./icons/logo.svg" alt="" width="132" height="36" /><img class="logo-dark" src="./icons/logo-dark.svg" alt="" width="132" height="36" /></a>
      {#if inApp}
        <a class="chip find" href="#/search" aria-label="Search"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg></a>
        <a class="chip" href="#/profile" aria-label="{streak()} day streak">
          <svg width="16" height="16" viewBox="0 0 24 24" fill={streak() ? '#c0392b' : '#8b97a3'} aria-hidden="true"><path d="M12 2.5c3.5 4 5.5 6.3 5.5 9.7a5.5 5.5 0 0 1-11 0c0-2 1-3.4 2.2-4.6.1 2 .9 3.2 2 3.4-.2-3 .1-5.7 1.3-8.5z" /></svg>
          {streak()}
        </a>
        {#key xpTotal()}<a class="chip bump" href="#/profile" aria-label="{xpTotal()} XP">{Math.round(xpShown.current)} XP</a>{/key}
        <ProfileMenu />
      {/if}
    </div>
  </header>

  <main class="sheet" class:wide={['hub', 'learn', 'tools', 'profile', 'settings', 'guide', 'ranks'].includes(section) || (section === 'train' && !parts[1])}>
    {#if !app.ready}
      <!-- Placeholder shapes in the layout of Home, shown only until the study content is ready. -->
      <div class="skel" aria-hidden="true">
        <i class="l w60"></i><i class="l w40"></i>
        <i class="b tall"></i><i class="b"></i>
        <i class="l w30"></i><i class="b row"></i><i class="b row"></i><i class="b row"></i>
      </div>
    {:else if app.error}
      <h1>Cannot start</h1>
      <p>{app.error}</p>
    {:else if readingLegal}
      <Settings page={parts[1]} />
    {:else}
      {#if app.notice}<p class="notice" role="status">{app.notice}</p>{/if}
      {#if section === 'hub'}<ContentUpdate />{/if}
      {#key hash}
        {#if section === 'learn'}
          <Learn tab={parts[1]} />
        {:else if section === 'cards'}
          <Cards module={parts[1]} />
        {:else if section === 'test'}
          <Placement />
        {:else if section === 'tools'}
          {#if parts[1] === 'rack'}<RackBuilder />
          {:else if parts[1] === 'checklist'}<Checklist />
          {:else if parts[1] === 'placement'}<UniformGuide />
          {:else if parts[1] === 'sizing'}<Sizing />
          {:else if parts[1] === 'drill'}<Drill />
          {:else}<Tools />{/if}
        {:else if section === 'ranks'}
          <RankStudy tab={parts[1]} />
        {:else if section === 'dev' && app.dev}
          <Dev />
        {:else if section === 'teach'}
          <Teach />
        {:else if section === 'drill'}
          <Drill tab={parts[1]} />
        {:else if section === 'search'}
          <Search />
        {:else if section === 'session'}
          <Session />
        {:else if section === 'guide'}
          <Guide />
        {:else if section === 'train'}
          {#if parts[1] === 'quiz'}<Quiz {params} />
          {:else if parts[1] === 'speed'}<Speed {params} />
          {:else if parts[1] === 'match'}<Match {params} />
          {:else if parts[1] === 'order'}<Order which={parts[2]} set={params.get('set')} />
          {:else if parts[1] === 'board'}<Board />
          {:else if parts[1] === 'radio'}<Radio />
          {:else if parts[1] === 'gig'}<GigLine />
          {:else}<Train custom={parts[1] === 'custom'} />{/if}
        {:else if section === 'profile'}
          {#if parts[1] === 'edit'}<EditProfile />{:else if parts[1] === 'classes'}<Classes />{:else}<Profile />{/if}
        {:else if section === 'settings'}
          <Settings page={parts[1] ?? ''} />
        {:else if known}
          <Hub />
        {:else}
          <div class="lost">
            <h1>Page not found</h1>
            <p>That link doesn't go anywhere in Cadet Compass. It may be old or mistyped.</p>
            <a class="btn primary" href="#/hub">Go to Home</a>
          </div>
        {/if}
      {/key}
    {/if}
  </main>

  {#if inApp && section === 'hub' && !app.levelUp}{#if inApk()}<UpdatePrompt />{:else}<ApkPrompt />{/if}{/if}
  {#if inApp}
    <nav class="bar" aria-label="Main">
      <div>
        <i class="pill {navDir}" class:off={navAt < 0} style="left: calc({Math.max(0, navAt)} * 100% / {NAV.length}); right: calc({NAV.length - 1 - Math.max(0, navAt)} * 100% / {NAV.length})"></i>
        {#each NAV as [id, name, icon]}
          <a href="#/{id}" aria-current={navSection === id ? 'page' : undefined}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={icon} pathLength="1" /></svg>
            <span>{name}</span>
          </a>
        {/each}
      </div>
    </nav>
  {/if}
{/if}

<div aria-live="polite">
  {#if app.toasts[0]}
    {#key app.toasts[0].key}<p class="toast">+{app.toasts[0].pts} XP <small>{app.toasts[0].label}</small></p>{/key}
  {/if}
</div>

{#if app.levelUp && !app.toasts.length}
  <div class="levelup" role="alertdialog" aria-modal="true" aria-labelledby="lvl-title">
    <div class="burst"><b>{app.levelUp}</b></div>
    <LevelBadge level={app.levelUp} size={96} />
    <h1 id="lvl-title">Level {app.levelUp}</h1>
    <p>New badge: {badgeText(app.levelUp)}. Keep your bearing.</p>
    <!-- svelte-ignore a11y_autofocus -->
    <button class="btn gold" autofocus onclick={() => (app.levelUp = 0)}>Continue</button>
  </div>
{/if}
