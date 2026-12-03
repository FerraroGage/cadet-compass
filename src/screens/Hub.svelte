<script lang="ts">
  // Home: today's goal, level and a short plan. Reference tables are on Learn.
  import { app, facts, today, fmtDate, level, streak, branchName, save, xpTotal } from '../lib/store.svelte';
  import { configured } from '../lib/backend';
  import { MODULES, quizzable, modulePriority, summarize } from '../lib/quiz';
  import Icon from '../lib/Icon.svelte';
  import RankInsignia from '../lib/RankInsignia.svelte';
  import { levelRank, rankOf } from '../lib/rankArt';

  const t = today();
  const p = app.profile!;
  const all = facts();
  const cards = all.filter((f) => quizzable(f, t));

  const goal = p.minutes || 10;
  const done = $derived(Math.min(goal, app.days[t] ?? 0));
  const due = $derived(cards.filter((f) => app.progress[f.id] && app.progress[f.id].due <= t).length);
  const lv = $derived(level());
  // Same sitting Cards.svelte opens: every due card, then new cards up to the daily minutes on the profile.
  const fresh = $derived(Math.min(cards.filter((f) => !app.progress[f.id]).length, p.minutes));
  const sitting = $derived(due + fresh);
  const rank = $derived(levelRank(p.branch, lv.level));
  const nextRank = $derived(levelRank(p.branch, lv.level + 1).name);
  const hasArt = $derived(!!rankOf(rank.service, rank.name));
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening';
  const named = !!p.name && p.name !== 'Cadet';
  const greeting = named ? `${hello}, Cadet ${p.name}.` : `Good ${hello.toLowerCase()}.`;
  const days = p.eventDate ? Math.round((Date.parse(p.eventDate) - Date.parse(t)) / 864e5) : null;

  // The plan: what is due, then new cards in the module that matters most, then a quiz on it.
  // Quizzes get longer with level, and timed from level 5.
  const order = modulePriority(p.goals, app.placement?.done ? summarize(app.placement.answers) : null);
  const focus = MODULES.find((m) => m.id === order.find((id) => cards.some((f) => f.module === id && !app.progress[f.id])))
    ?? MODULES.find((m) => m.id === order[0])!;
  const quiz = $derived(`#/train/quiz?module=${focus.id}&n=${lv.level >= 4 ? 15 : 10}${lv.level >= 5 ? '&timer=20' : ''}`);
  const plan = $derived([
    !app.placement?.done && ['#/test', 'Take the placement test', 'Finds your strengths and gaps', '+50 XP', 'target'],
    due > 0 && ['#/cards', `Review ${due} due ${due === 1 ? 'card' : 'cards'}`, 'What you missed comes back first', '+10 XP', 'cards'],
    [`#/cards/${focus.id}`, `Learn new ${focus.name} cards`, `Up to ${goal} cards, picked for your goals`, '+10 XP', focus.id],
    [quiz, `Quiz: ${focus.name}`, 'Pass with 70 percent. More XP for a higher score.', 'up to +30 XP', 'quiz'],
  ].filter(Boolean) as string[][]);
  const R = 34, C = 2 * Math.PI * R;
  // Guests are asked now and then to make an account, so a lost phone does not take their progress with it.
  // "Not now" puts it off for 5 days.
  const NUDGE_DAYS = 5;
  // Only asked once a first session is finished.
  const finished = app.ledger.some((e) => e.kind === 'lesson' || e.kind === 'quiz') || Object.keys(app.days).some((d) => d < t);
  const nudge = $derived(configured && !app.user && xpTotal() > 0 && finished && (!app.nudgeAt || (Date.parse(t) - Date.parse(app.nudgeAt)) / 864e5 >= NUDGE_DAYS));
</script>

<div class="home">
<div class="main">
<h1>{greeting}</h1>
<p class="label">{[branchName(p.branch) + ' JROTC', p.level, p.region].filter(Boolean).join(' / ')}</p>
{#if p.eventType && days !== null && days >= 0}
  <p class="notice"><strong>{p.eventType}</strong> in {days} {days === 1 ? 'day' : 'days'}, on {fmtDate(p.eventDate)}.</p>
{/if}

{#if !cards.length}
  <p class="notice"><strong>Study content for {branchName(p.branch)} JROTC is not published yet.</strong> Nothing here is invented, so each branch is added only once it has been checked against that program's own publications. You can switch program in <a href="#/profile/edit">your profile</a>.</p>
{:else}
  <div class="today">
    <div class="ringwrap" role="img" aria-label="Daily goal: {done} of {goal} items done today">
      <svg class="ring" width="88" height="88" viewBox="0 0 88 88"><circle class="t" cx="44" cy="44" r={R} /><circle class="v" cx="44" cy="44" r={R} stroke-dasharray={C} stroke-dashoffset={C * (1 - done / goal)} /></svg>
      <b>{done}/{goal}</b>
    </div>
    <div>
      <h2>{sitting ? `${sitting} ${sitting === 1 ? 'card' : 'cards'} to study` : 'No cards waiting'}</h2>
      <p>{due} {due === 1 ? 'review' : 'reviews'} + {fresh} new. Daily goal: {done >= goal ? 'met' : `${done} of ${goal} items`}.{streak() ? ` ${streak()}-day streak.` : ''}</p>
    </div>
    <a class="btn primary" href="#/cards">{due ? 'Study now' : 'Learn new cards'}</a>
  </div>

  <a class="rankcard" href="#/profile" aria-label="Study rank: {rank.name}. {lv.into} of {lv.span} XP to {nextRank}.">
    <span class="pic">{#if hasArt}<RankInsignia rank={rank.name} service={rank.service} size={44} label="" />{:else}<span class="num">{lv.level}</span>{/if}</span>
    <span class="txt"><small>Study rank, earned with XP</small><b>{rank.name}</b><small>{lv.into} / {lv.span} XP to {nextRank}</small></span>
    <span class="meter"><i style="width: {(lv.into / lv.span) * 100}%"></i></span>
  </a>

  {#if nudge}
    <div class="nudge" role="region" aria-label="Save your progress">
      <h2>Save your progress</h2>
      <p>Your {xpTotal()} XP{streak() ? ` and ${streak()}-day streak are` : ' is'} only on this device. A free account keeps {streak() ? 'them' : 'it'} safe if you lose or change phones, and lets you join your class's leaderboard.</p>
      <div class="row"><a class="btn" href="#/login?mode=up&next=/hub">Create account</a><button class="btn link" onclick={() => save('nudgeAt', t)}>Not now</button></div>
    </div>
  {/if}

  <h2>Today's plan</h2>
  <ol class="plan">
    {#each plan as [href, name, note, xp, icon]}
      <li><a {href}><span class="n"><Icon name={icon} size={20} /></span><span><strong>{name}</strong><small>{note}</small></span><span class="xp">{xp}</span></a></li>
    {/each}
  </ol>

  <h2>Quick play</h2>
  <div class="actions">
    <a class="act" href="#/train/speed"><Icon name="speed" /><b>Speed Round</b><small>10 questions against the clock</small></a>
    <a class="act" href="#/train/match"><Icon name="match" /><b>Match Up</b><small>Pair questions with answers</small></a>
  </div>
{/if}

<p class="help" style="margin-top: 24px">Your instructor and your unit's standing orders outrank anything in this app. Cadet Compass is an unofficial study aid.</p>
</div>

  <aside class="tools" aria-label="Tools">
    <h2>Tools</h2>
    <ul class="menu">
      {#if p.branch === 'usmc'}
        <li><a href="#/tools/rack"><span><b>Ribbon rack builder</b><small>Build and check a rack</small></span></a></li>
        <li><a href="#/tools/placement"><span><b>Placement guide</b><small>Where each item goes</small></span></a></li>
        <li><a href="#/tools/checklist"><span><b>Inspection checklist</b><small>Walk through a uniform check</small></span></a></li>
        <li><a href="#/tools/sizing"><span><b>Sizing calculator</b><small>Find a size from measurements</small></span></a></li>
      {/if}
      <li><a href="#/tools/drill"><span><b>Drill commands</b><small>Commands and how they are given</small></span></a></li>
    </ul>
  </aside>
</div>

<style>
  .home { display: block; }
  .tools { display: none; }
  @media (min-width: 800px) {
    .home { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 32px; align-items: start; }
    .tools { display: block; }
  }
  .rankcard { display: grid; grid-template-columns: 48px 1fr; align-items: center; gap: 8px 12px; margin-top: 16px; padding: 12px 16px; border: var(--rule); border-radius: var(--r); background: var(--sheet); color: var(--ink); text-decoration: none; }
  .rankcard .pic { display: grid; place-items: center; width: 48px; height: 48px; }
  .rankcard .num { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 13px; background: var(--fill); font-weight: 700; }
  .rankcard .txt small { display: block; color: var(--ink-2); font-size: 0.8125rem; }
  .rankcard .txt b { display: block; font-weight: 700; }
  .rankcard .meter { grid-column: 1 / -1; }
  .today { background: var(--sheet); color: var(--ink); border: var(--rule); }
  .today .ring .t { stroke: var(--line); }
  .today .ring .v { stroke: var(--accent); }
  .nudge { margin-top: 16px; padding: 16px; border: var(--rule); border-radius: var(--r); background: var(--fill); color: var(--ink); }
  .nudge h2 { margin: 0; }
  .nudge p { margin: 6px 0 0; }
</style>
