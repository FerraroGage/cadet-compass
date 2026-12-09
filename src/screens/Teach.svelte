<script lang="ts">
  // For instructors: enter the code a class gave you, then see each member's study totals.
  // The server sends totals only (supabase/instructors.sql): no emails, regions, answers or scores.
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
  let sort = $state<'name' | 'points' | 'days_active' | 'learned' | 'due'>('name');

  const cls = $derived(classes.find((c) => c.class_id === current));
  const sorted = $derived([...rows].sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : (b[sort] as number) - (a[sort] as number))));
  const modName = (id: string | null) => MODULES.find((m) => m.id === id)?.name ?? '';
  const avg = (k: 'points' | 'days_active' | 'learned') => (rows.length ? Math.round(rows.reduce((s, r) => s + r[k], 0) / rows.length) : 0);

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
      <p class="help">Average: {avg('points')} XP this week, {avg('days_active')} of the last 7 days studied, {avg('learned')} cards learned.</p>
      <label class="field sortby"><span class="label">Sort by</span>
        <select bind:value={sort}>
          <option value="name">Name</option><option value="points">XP this week</option><option value="days_active">Days studied</option><option value="learned">Cards learned</option><option value="due">Cards due</option>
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
            </dl>
            {#if Object.keys(r.modules).length}
              <details class="fold"><summary>Cards learned by subject</summary>
                <ul class="mods">{#each MODULES.filter((m) => m.id in r.modules) as m}<li><span>{m.name}</span><b>{r.modules[m.id]}</b></li>{/each}</ul>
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
  form.row input { flex: 1; min-width: 0; min-height: 44px; }
</style>
