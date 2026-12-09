<script lang="ts">
  // For instructors: enter the code a class gave you, then see how each member is doing and what they miss.
  // The server sends study data only (supabase/instructors.sql): no emails or regions.
  import { app, fmtDate } from '../lib/store.svelte';
  import * as api from '../lib/backend';
  import { MODULES } from '../lib/quiz';
  import Avatar from '../lib/Avatar.svelte';

  let classes = $state<api.TaughtRow[]>([]);
  let current = $state<string | null>(null);
  let rows = $state<api.ReportRow[]>([]);
  let me = $state<api.InstructorRow | null>(null);
  let loading = $state(true);
  let missing = $state(false); // the database has no instructor functions yet
  let msg = $state('');
  let ok = $state('');
  let code = $state('');
  let busy = $state(false);
  let sort = $state<'name' | 'points' | 'days_active' | 'learned' | 'due' | 'quiz' | 'misses'>('name');

  const cls = $derived(classes.find((c) => c.class_id === current));
  const misses = (r: api.ReportRow) => Object.values(r.modules).reduce((s, m) => s + m.misses, 0);
  const key = (r: api.ReportRow): number =>
    sort === 'quiz' ? (r.quiz_week ?? -1) : sort === 'misses' ? misses(r) : sort === 'name' ? 0 : r[sort];
  // Quiz average sorts low first, so the cadets who need help are at the top.
  const sorted = $derived([...rows].sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : sort === 'quiz' ? key(a) - key(b) : key(b) - key(a))));
  const modName = (id: string | null) => MODULES.find((m) => m.id === id)?.name ?? '';
  const avg = (k: 'points' | 'days_active' | 'learned') => (rows.length ? Math.round(rows.reduce((s, r) => s + r[k], 0) / rows.length) : 0);
  const pct = (n: number | null) => (n === null ? '' : `${Math.round(Number(n) * 100)}%`);
  // Facts from every program, since a cadet can study another program's cards.
  const byId = $derived(new Map((app.bundle?.facts ?? []).map((f) => [f.id, f])));
  const cardText = (id: string) => byId.get(id)?.text ?? id.split('.').slice(2).join('.').replace(/-/g, ' ');
  const trend = (r: api.ReportRow) => {
    if (r.quiz_week === null || r.quiz_last_week === null) return '';
    const d = Math.round((Number(r.quiz_week) - Number(r.quiz_last_week)) * 100);
    return d > 0 ? `up ${d} from last week` : d < 0 ? `down ${-d} from last week` : 'same as last week';
  };
  const quizzed = $derived(rows.filter((r) => r.quiz_week !== null));
  const classQuiz = $derived(quizzed.length ? quizzed.reduce((s, r) => s + Number(r.quiz_week), 0) / quizzed.length : null);
  // Subjects and cards the whole class misses most: misses summed across members, and how many cadets missed each card.
  const hardSubjects = $derived(
    MODULES.map((m) => ({ ...m, misses: rows.reduce((s, r) => s + (r.modules[m.id]?.misses ?? 0), 0) }))
      .filter((m) => m.misses > 0).sort((a, b) => b.misses - a.misses).slice(0, 3));
  const hardCards = $derived.by(() => {
    const t = new Map<string, { id: string; misses: number; cadets: number }>();
    for (const r of rows) for (const c of r.missed) {
      const e = t.get(c.id) ?? { id: c.id, misses: 0, cadets: 0 };
      e.misses += c.misses; e.cadets += 1; t.set(c.id, e);
    }
    return [...t.values()].sort((a, b) => b.cadets - a.cadets || b.misses - a.misses).slice(0, 5);
  });
  // What to tell a cadet to work on next, from their own numbers.
  function advice(r: api.ReportRow): string[] {
    const out: string[] = [];
    if (r.weakest) out.push(`Review ${modName(r.weakest)}: it has the most misses.`);
    if (r.due > 0) out.push(`Clear ${r.due} ${r.due === 1 ? 'card that is' : 'cards that are'} due for review.`);
    if (r.days_active < 3) out.push('Study more days a week. Short daily sessions stick better.');
    if (r.quiz_week !== null && Number(r.quiz_week) < 0.7) out.push('Quiz average is under 70%. Go over the missed cards, then quiz again.');
    if (r.quizzes_week === 0) out.push('No quizzes this week.');
    return out;
  }

  async function load(pick?: string | null) {
    const r = await api.instructorClasses();
    loading = false;
    if (r.error) { missing = /instructor_classes|function/i.test(r.error); if (!missing) msg = r.error; return; }
    classes = r.data ?? [];
    current = pick && classes.some((c) => c.class_id === pick) ? pick : (classes[0]?.class_id ?? null);
    await open();
  }
  async function open() {
    rows = []; me = null;
    if (!current) return;
    const [r, t] = await Promise.all([api.classReport(current), api.listInstructors(current)]);
    if (r.error) { msg = r.error; return; }
    rows = r.data ?? [];
    me = t.data?.find((x) => x.me) ?? null;
  }
  async function enter(e: Event) {
    e.preventDefault();
    busy = true; msg = ''; ok = '';
    const r = await api.becomeInstructor(code);
    busy = false;
    if (r.error || r.data?.problem) { msg = r.error || r.data!.problem!; return; }
    code = '';
    await load(r.data?.class_id);
    ok = 'You are now an instructor for this class.';
  }
  async function leave() {
    if (!cls || !me || !confirm(`Stop being an instructor for ${cls.name}? You'll need a new code to see its report again.`)) return;
    busy = true;
    const r = await api.removeInstructor(cls.class_id, me.instructor);
    busy = false;
    if (r.error) { msg = r.error; return; }
    await load(null);
  }

  $effect(() => { if (api.configured && app.user) void load(); else loading = false; });
</script>

<h1>Instructor view</h1>

{#if !api.configured}
  <p class="notice">Classes need accounts, which are not turned on in this copy of the app yet.</p>
{:else if !app.user}
  <p class="notice">Make a free account or sign in, then enter the instructor code your class gave you.</p>
  <div class="row"><a class="btn primary wide" href="#/login?mode=up&next=/teach">Create account</a><a class="btn wide" href="#/login?mode=in&next=/teach">Sign in</a></div>
{:else if missing}
  <p class="notice">The instructor view isn't turned on yet.</p>
{:else}
  {#if msg}<p class="err" role="alert">{msg}</p>{/if}
  {#if ok}<p class="notice" role="status">{ok}</p>{/if}

  {#if loading}
    <div class="lbskel" aria-hidden="true"></div>
  {:else}
    {#if classes.length > 1}
      <nav class="tabs" aria-label="Classes you teach">
        {#each classes as c}<a href="#/teach" aria-current={c.class_id === current ? 'page' : undefined} onclick={(e) => { e.preventDefault(); current = c.class_id; void open(); }}>{c.name}</a>{/each}
      </nav>
    {/if}

    {#if cls}
      <h2>{cls.name} <span class="label">{cls.members} {cls.members === 1 ? 'cadet' : 'cadets'}</span></h2>
      <p class="help">Average: {avg('points')} XP this week, {avg('days_active')} of the last 7 days studied, {avg('learned')} cards learned{classQuiz !== null ? `, ${pct(classQuiz)} on quizzes` : ''}.</p>
      {#if hardSubjects.length || hardCards.length}
        <section class="sum" aria-label="What the class struggles with">
          {#if hardSubjects.length}
            <p class="label">Hardest subjects</p>
            <ul class="mods">{#each hardSubjects as m}<li><span>{m.name}</span><b>{m.misses} misses</b></li>{/each}</ul>
          {/if}
          {#if hardCards.length}
            <p class="label">Cards the class misses most</p>
            <ul class="cards">{#each hardCards as c (c.id)}<li><span>{cardText(c.id)}</span><small>{c.cadets} {c.cadets === 1 ? 'cadet' : 'cadets'}, {c.misses} misses</small></li>{/each}</ul>
          {/if}
        </section>
      {/if}
      <label class="field sortby"><span class="label">Sort by</span>
        <select bind:value={sort}>
          <option value="name">Name</option><option value="points">XP this week</option><option value="days_active">Days studied</option><option value="learned">Cards learned</option><option value="due">Cards due</option><option value="quiz">Lowest quiz average</option><option value="misses">Most misses</option>
        </select>
      </label>
      <ul class="rep">
        {#each sorted as r (r.member)}
          <li>
            <div class="repwho"><Avatar id={r.avatar} size={36} /><b>{r.name}</b></div>
            <dl>
              <div><dt>XP this week</dt><dd>{r.points}</dd></div>
              <div><dt>Days studied</dt><dd>{r.days_active} of 7</dd></div>
              <div><dt>Last studied</dt><dd>{r.last_day ? fmtDate(r.last_day) : 'Not yet'}</dd></div>
              <div><dt>Cards learned</dt><dd>{r.learned}</dd></div>
              <div><dt>Cards due</dt><dd>{r.due}</dd></div>
              <div><dt>Most misses</dt><dd>{modName(r.weakest) || 'None'}</dd></div>
              <div><dt>Quiz average</dt><dd>{r.quiz_week === null ? 'No quizzes' : pct(r.quiz_week)}</dd>{#if trend(r)}<small class="trend">{trend(r)}</small>{/if}</div>
              <div><dt>Quizzes this week</dt><dd>{r.quizzes_week}</dd></div>
            </dl>
            {#if advice(r).length}
              <p class="label work">To work on</p>
              <ul class="advice">{#each advice(r) as a}<li>{a}</li>{/each}</ul>
            {/if}
            {#if r.missed.length}
              <details class="fold"><summary>Cards missed most ({r.missed.length})</summary>
                <ul class="cards">{#each r.missed as c (c.id)}<li><span>{cardText(c.id)}</span><small>{c.misses} {c.misses === 1 ? 'miss' : 'misses'}</small></li>{/each}</ul>
              </details>
            {/if}
            {#if Object.keys(r.modules).length}
              <details class="fold"><summary>By subject</summary>
                <table class="subj">
                  <thead><tr><th scope="col">Subject</th><th scope="col">Learned</th><th scope="col">Misses</th></tr></thead>
                  <tbody>{#each MODULES.filter((m) => m.id in r.modules) as m}<tr><th scope="row">{m.name}</th><td>{r.modules[m.id].learned}</td><td>{r.modules[m.id].misses}</td></tr>{/each}</tbody>
                </table>
              </details>
            {/if}
          </li>
        {/each}
      </ul>
      <p class="help">Only cadets with an account who joined this class are here. Totals come from what each cadet's app has synced.</p>
      {#if me}<div class="row"><button class="btn danger" onclick={leave} disabled={busy}>Stop being an instructor here</button></div>{/if}
    {:else}
      <p class="notice">You aren't an instructor for any class yet.</p>
    {/if}

    <h2>Enter an instructor code</h2>
    <p class="help">The cadet who runs the class makes the code in Classes. It works once, within a day.</p>
    <form onsubmit={enter} class="row">
      <input aria-label="Instructor code" bind:value={code} placeholder="10 character code" maxlength="13" autocomplete="off" autocapitalize="characters" spellcheck="false" required />
      <button class="btn primary" type="submit" disabled={busy}>Enter</button>
    </form>
  {/if}
{/if}

<style>
  .lbskel { height: 56px; margin-top: 8px; border-radius: var(--r); background: var(--fill); animation: pulse 1.2s ease-in-out infinite; }
  .sortby { max-width: 16rem; }
  .rep { list-style: none; margin: 12px 0 0; padding: 0; display: grid; gap: 12px; }
  .rep > li { margin: 0; padding: 12px 14px; border: var(--rule); border-radius: var(--r); background: var(--sheet); }
  .repwho { display: flex; align-items: center; gap: 10px; }
  .rep dl { display: grid; grid-template-columns: repeat(auto-fill, minmax(9rem, 1fr)); gap: 8px 16px; margin: 10px 0 0; }
  .rep dt { color: var(--ink-2); font-size: 0.8125rem; }
  .rep dd { margin: 0; font-weight: 700; font-variant-numeric: tabular-nums; }
  .rep .fold { margin-top: 10px; }
  .mods { list-style: none; margin: 0; padding: 0 16px 12px; }
  .mods li { display: flex; justify-content: space-between; margin: 4px 0; }
  .sum { margin-top: 12px; padding: 12px 14px; border: var(--rule); border-radius: var(--r); background: var(--sheet); }
  .sum .mods { padding: 0 0 8px; }
  .cards { list-style: none; margin: 0; padding: 0 16px 12px; }
  .sum .cards { padding: 0; }
  .cards li { display: grid; gap: 2px; margin: 8px 0; }
  .cards small, .trend { color: var(--ink-2); font-size: 0.8125rem; }
  .trend { display: block; }
  .work { margin-top: 12px; }
  .advice { margin: 4px 0 0; padding-left: 20px; }
  .advice li { margin: 2px 0; }
  .subj { width: calc(100% - 32px); margin: 0 16px 12px; border-collapse: collapse; font-variant-numeric: tabular-nums; }
  .subj th, .subj td { text-align: left; padding: 4px 0; }
  .subj td, .subj thead th + th { text-align: right; }
  form.row input { flex: 1; min-width: 0; min-height: 44px; }
</style>
