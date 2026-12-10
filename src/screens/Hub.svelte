<script lang="ts">
  // Home: one button for today's session, the daily goal, and what to study next. Reference tables are on Learn.
  import { app, facts, today, fmtDate, level, streak, branchName, save, xpTotal } from '../lib/store.svelte';
  import { configured } from '../lib/backend';
  import { MODULES, quizzable, modulePriority, summarize } from '../lib/quiz';
  import Icon from '../lib/Icon.svelte';
  import { lastRun } from '../lib/run';
  import LevelBadge from '../lib/LevelBadge.svelte';
  import { badgeOf, badgeText } from '../lib/levelBadge';
  import { capOf, studyPath, nextStep, withEvent, eventModules, daysTo, focusModule } from '../lib/path';

  const t = today();
  const p = app.profile!;
  const cards = facts().filter((f) => quizzable(f, t));

  const goal = p.minutes || 10;
  const done = $derived(Math.min(goal, app.days[t] ?? 0));
  const due = $derived(cards.filter((f) => app.progress[f.id] && app.progress[f.id].due <= t).length);
  const fresh = $derived(Math.min(cards.filter((f) => !app.progress[f.id]).length, goal));
  const lv = $derived(level());
  const metal = $derived(badgeOf(lv.level).metal);
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening';
  const named = !!p.name && p.name !== 'Cadet';
  const greeting = named ? `${hello}, Cadet ${p.name}.` : `Good ${hello.toLowerCase()}.`;
  const days = daysTo(p.eventDate, t);

  // Within two weeks of an event, its subjects come first, in the session quiz and in the study path.
  const order = withEvent(modulePriority(p.goals, app.placement?.done ? summarize(app.placement.answers) : null), p.eventType, days);
  const focus = MODULES.find((m) => m.id === focusModule(order, cards, app.progress))!;
  const cap = capOf(p);
  const steps = $derived(studyPath(p.branch, cards, cap, app.progress, order, eventModules(p.eventType, days)));
  const step = $derived(nextStep(steps));
  const R = 30, C = 2 * Math.PI * R;
  // Guests are asked now and then to make an account, so a lost phone does not take their progress with it.
  // "Not now" puts it off for 5 days. Only asked once a first session is finished.
  const NUDGE_DAYS = 5;
  const run = lastRun();
  const finished = app.ledger.some((e) => e.kind === 'lesson' || e.kind === 'quiz') || Object.keys(app.days).some((d) => d < t);
  const nudge = $derived(configured && !app.user && xpTotal() > 0 && finished && (!app.nudgeAt || (Date.parse(t) - Date.parse(app.nudgeAt)) / 864e5 >= NUDGE_DAYS));
</script>

<h1>{greeting}</h1>
<p class="label">{[branchName(p.branch) + ' JROTC', p.level, p.region].filter(Boolean).join(' / ')}</p>
{#if run}<p class="notice">You left a quiz partway: {run.label}. <a href={run.hash}>Pick up where you left off</a></p>{/if}

{#if !cards.length}
  <p class="notice"><strong>Study content for {branchName(p.branch)} JROTC is not published yet.</strong> Each program is added once it has been checked against that program's own publications. You can switch program in <a href="#/profile/edit">your profile</a>.</p>
{:else}
  <section class="today" aria-labelledby="today-h">
    <div class="ringwrap" role="img" aria-label="Daily goal: {done} of {goal} cards done today">
      <svg class="ring" width="76" height="76" viewBox="0 0 76 76"><circle class="t" cx="38" cy="38" r={R} /><circle class="v" cx="38" cy="38" r={R} stroke-dasharray={C} stroke-dashoffset={C * (1 - done / goal)} /></svg>
      <b>{done}/{goal}</b>
    </div>
    <div>
      <h2 id="today-h">{done >= goal ? 'Daily goal met' : `${goal - done} to go today`}</h2>
      <p>Warm-up, {due + fresh ? `${due + fresh} ${due + fresh === 1 ? 'card' : 'cards'}` : 'your cards'}, then a short {focus.name} quiz.{streak() ? ` ${streak()}-day streak.` : ''}</p>
    </div>
    <a class="btn primary wide" href="#/session">Start today's session</a>
  </section>

  {#if p.eventType && days !== null}
    <p class="event"><strong>{p.eventType}</strong> in {days} {days === 1 ? 'day' : 'days'}, on {fmtDate(p.eventDate)}.{days <= 14 ? ' Its subjects come first.' : ''}</p>
  {:else}
    <p class="event"><a href="#/profile/edit">Inspection or board coming up? Add the date.</a></p>
  {/if}

  <a class="rankcard" href="#/profile" aria-label="Level {lv.level}, {badgeText(lv.level)}. {lv.into} of {lv.span} XP to level {lv.level + 1}.">
    <span class="pic"><LevelBadge level={lv.level} /></span>
    <span class="txt"><b>Level {lv.level}{metal ? ` / ${metal}` : ''}</b><small>{lv.into} / {lv.span} XP to level {lv.level + 1}</small></span>
    <span class="meter"><i style="width: {(lv.into / lv.span) * 100}%"></i></span>
  </a>

  {#if nudge}
    <div class="nudge" role="region" aria-label="Save your progress">
      <h2>Save your progress</h2>
      <p>Your {xpTotal()} XP{streak() ? ` and ${streak()}-day streak are` : ' is'} only on this device. A free account keeps {streak() ? 'them' : 'it'} safe if you lose or change phones, and lets you join your class's leaderboard.</p>
      <div class="row"><a class="btn" href="#/login?mode=up&next=/hub">Create account</a><button class="btn link" onclick={() => save('nudgeAt', t)}>Not now</button></div>
    </div>
  {/if}

  {#if step}
    <h2>Next to learn</h2>
    <a class="nextstep" href={step.href}>
      <span><b>{step.name}</b><small>{step.learned} of {step.facts.length} learned</small></span>
      <span class="meter"><i style="width: {(step.learned / step.facts.length) * 100}%"></i></span>
    </a>
  {/if}

  <h2>Quick play</h2>
  <div class="actions">
    <a class="act" href="#/train/speed"><Icon name="speed" /><b>Speed Round</b><small>10 questions against the clock</small></a>
    <a class="act" href="#/train/match"><Icon name="match" /><b>Match Up</b><small>Pair questions with answers</small></a>
  </div>
{/if}

<p class="help" style="margin-top: 24px">Your instructor and your unit's standing orders outrank anything in this app. Cadet Compass is an unofficial study aid.</p>
<p class="help">You're on version {__APP_VERSION__}. <a href="#/settings/changes">See what's new</a>.</p>

<style>
  .today { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 12px 16px; margin-top: 12px; padding: 16px; border: var(--rule); border-radius: var(--r); background: var(--sheet); color: var(--ink); }
  .today h2 { margin: 0; font-size: 1.125rem; }
  .today p { margin: 2px 0 0; color: var(--ink-2); font-size: 0.9375rem; }
  .today .btn { grid-column: 1 / -1; min-height: 52px; font-size: 1.0625rem; }
  .today .ring .t { stroke: var(--line); }
  .today .ring .v { stroke: var(--accent); }
  .event { margin: 12px 0 0; }
  .rankcard { display: grid; grid-template-columns: 48px 1fr; align-items: center; gap: 8px 12px; margin-top: 16px; padding: 12px 16px; border: var(--rule); border-radius: var(--r); background: var(--sheet); color: var(--ink); text-decoration: none; }
  .rankcard .pic { display: grid; place-items: center; width: 48px; height: 48px; }
  .rankcard .txt small { display: block; color: var(--ink-2); font-size: 0.8125rem; }
  .rankcard .txt b { display: block; font-weight: 700; }
  .rankcard .meter { grid-column: 1 / -1; }
  .nextstep { display: grid; gap: 8px; min-height: 44px; padding: 12px 16px; border: var(--rule); border-radius: var(--r); background: var(--sheet); color: var(--ink); text-decoration: none; }
  .nextstep b { display: block; }
  .nextstep small { color: var(--ink-2); font-size: 0.875rem; }
  .nudge { margin-top: 16px; padding: 16px; border: var(--rule); border-radius: var(--r); background: var(--fill); color: var(--ink); }
  .nudge h2 { margin: 0; }
  .nudge p { margin: 6px 0 0; }
</style>
