<script lang="ts">
  // Classes: join with a code, see who in the class earned the most XP this week, and, for the cadet
  // who runs it, manage members and link other classes. Only names, avatars and weekly XP are shown.
  import { app } from '../lib/store.svelte';
  import * as api from '../lib/backend';
  import Avatar from '../lib/Avatar.svelte';

  let classes = $state<api.ClassRow[]>([]);
  let current = $state<string | null>(null);
  let board = $state<api.BoardRow[]>([]);
  let linked = $state<api.LinkedRow[]>([]);
  let loading = $state(true);
  let msg = $state('');
  let ok = $state('');
  let code = $state('');
  let name = $state('');
  let linkCode = $state('');
  let madeLink = $state('');
  // Null until the database answers: then the instructor features show (supabase/instructors.sql).
  let teachers = $state<api.InstructorRow[] | null>(null);
  let madeTeach = $state('');
  let busy = $state(false);

  const cls = $derived(classes.find((c) => c.class_id === current));
  /** Codes are shown in two groups of five, the way people read them out. */
  const spaced = (c: string) => c.slice(0, 5) + ' ' + c.slice(5);

  async function run<T>(p: Promise<{ data?: T; error?: string }>, done?: (d: T | undefined) => unknown) {
    busy = true; msg = ''; ok = '';
    const r = await p;
    busy = false;
    if (r.error) msg = r.error;
    else await done?.(r.data);
    return !r.error;
  }

  async function load(pick?: string | null) {
    const r = await api.myClasses();
    loading = false;
    if (r.error) { msg = r.error; return; }
    classes = r.data ?? [];
    current = pick !== undefined && classes.some((c) => c.class_id === pick) ? pick : (classes[0]?.class_id ?? null);
    await open();
  }
  async function open() {
    board = []; linked = []; madeLink = ''; madeTeach = '';
    if (!current) return;
    const [b, l, t] = await Promise.all([api.classBoard(current), api.linkedBoard(current), api.listInstructors(current)]);
    if (b.error || l.error) { msg = b.error || l.error || ''; return; }
    board = b.data ?? [];
    linked = l.data ?? [];
    teachers = t.error ? null : (t.data ?? []);
  }

  async function join(e: Event) {
    e.preventDefault();
    await run(api.joinClass(code), async (d) => {
      if (d?.problem) { msg = d.problem; return; }
      code = '';
      await load(d?.class_id);
      ok = 'You joined the class.';
    });
  }
  async function create(e: Event) {
    e.preventDefault();
    await run(api.createClass(name), async (d) => {
      if (d?.problem) { msg = d.problem; return; }
      name = '';
      await load(d?.class_id);
      ok = 'Class made. Share the join code with your classmates.';
    });
  }
  async function leave() {
    if (!cls) return;
    const q = cls.owner ? `Delete ${cls.name}? Everyone is removed from it and its leaderboard is gone. This cannot be undone.` : `Leave ${cls.name}? You can join again with the code.`;
    if (!confirm(q)) return;
    await run(api.leaveClass(cls.class_id), () => load(null));
  }
  async function remove(r: api.BoardRow) {
    if (!confirm(`Remove ${r.name} from the class? They can join again only with a new code if you reset it.`)) return;
    await run(api.removeMember(r.member), open);
  }
  async function newCode() {
    if (!cls || !confirm('Make a new join code? The old one stops working. Members already in stay in.')) return;
    await run(api.resetCode(cls.class_id), () => load(cls.class_id));
  }
  async function makeLink() {
    if (!cls) return;
    await run(api.makeLinkCode(cls.class_id), (d) => { madeLink = d ?? ''; });
  }
  async function link(e: Event) {
    e.preventDefault();
    if (!cls) return;
    await run(api.linkClass(cls.class_id, linkCode), async (d) => {
      if (d) { msg = d; return; }
      linkCode = '';
      await open();
      ok = 'Classes linked.';
    });
  }
  async function unlink(other: api.LinkedRow) {
    if (!cls || !confirm(`Unlink ${other.name}?`)) return;
    await run(api.unlinkClass(cls.class_id, other.class_id), open);
  }
  async function makeTeach() {
    if (!cls) return;
    await run(api.makeInstructorCode(cls.class_id), (d) => { madeTeach = d ?? ''; });
  }
  async function dropTeacher(t: api.InstructorRow) {
    if (!cls || !confirm(`Remove ${t.name} as an instructor? They stop seeing the class report.`)) return;
    await run(api.removeInstructor(cls.class_id, t.instructor), open);
  }
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); ok = 'Code copied.'; } catch { ok = ''; }
  }

  $effect(() => { if (api.configured && app.user) void load(); else loading = false; });
</script>

<h1>Classes</h1>
<p class="label">Join your class with its code and see who studied the most this week.</p>

{#if !api.configured}
  <p class="notice">Classes need accounts, which are not turned on in this copy of the app yet.</p>
{:else if !app.user}
  <p class="notice">Make a free account or sign in to join a class. Classmates see only your display name, avatar and XP this week.</p>
  <div class="row"><a class="btn primary wide" href="#/login?mode=up&next=/profile/classes">Create account</a><a class="btn wide" href="#/login?mode=in&next=/profile/classes">Sign in</a></div>
{:else}
  {#if msg}<p class="err" role="alert">{msg}</p>{/if}
  {#if ok}<p class="notice" role="status">{ok}</p>{/if}

  {#if loading}
    <div class="lbskel" aria-hidden="true"></div><div class="lbskel" aria-hidden="true"></div>
  {:else}
    {#if classes.length > 1}
      <nav class="tabs" aria-label="Your classes">
        {#each classes as c}<a href="#/profile/classes" aria-current={c.class_id === current ? 'page' : undefined} onclick={(e) => { e.preventDefault(); current = c.class_id; void open(); }}>{c.name}</a>{/each}
      </nav>
    {/if}

    {#if cls}
      <h2 class="menuhead">{cls.name} <span class="label">{cls.members} {cls.members === 1 ? 'member' : 'members'}</span></h2>
      <ol class="lb" aria-label="XP this week">
        {#each board as r, i (r.member)}
          <li class:me={r.me}>
            <span class="pos">{i + 1}</span>
            <Avatar id={r.avatar} size={36} />
            <span class="nm"><b>{r.name}{r.me ? ' (you)' : ''}</b>{#if r.owner}<small>Runs the class</small>{/if}</span>
            <span class="pts">{r.points} XP</span>
            {#if cls.owner && !r.me}<button class="btn" onclick={() => remove(r)} disabled={busy} aria-label="Remove {r.name}">Remove</button>{/if}
          </li>
        {/each}
      </ol>
      <p class="help">Counted since Monday.</p>

      {#if teachers?.length}
        <h2 class="menuhead">Instructors</h2>
        <ul class="lb">
          {#each teachers as t (t.instructor)}
            <li><span class="nm"><b>{t.name}</b><small>Sees study totals, not answers</small></span>
              {#if cls.owner}<button class="btn" onclick={() => dropTeacher(t)} disabled={busy} aria-label="Remove {t.name} as an instructor">Remove</button>{/if}
            </li>
          {/each}
        </ul>
      {/if}

      {#if linked.length > 1}
        <h2 class="menuhead">Linked classes</h2>
        <ol class="lb" aria-label="Linked classes, XP this week">
          {#each linked as l, i (l.class_id)}
            <li class:me={l.mine}>
              <span class="pos">{i + 1}</span>
              <span class="nm"><b>{l.name}</b><small>{l.members} members, {l.members ? Math.round(l.points / l.members) : 0} XP each on average</small></span>
              <span class="pts">{l.points} XP</span>
              {#if cls.owner && !l.mine}<button class="btn" onclick={() => unlink(l)} disabled={busy} aria-label="Unlink {l.name}">Unlink</button>{/if}
            </li>
          {/each}
        </ol>
      {/if}

      {#if cls.owner && cls.join_code}
        <h2 class="menuhead">Run the class</h2>
        <div class="runbox">
          <p class="label" style="margin: 0">Join code</p>
          <p class="code">{spaced(cls.join_code)}</p>
          <div class="row">
            <button class="btn" onclick={() => copy(cls.join_code!)}>Copy code</button>
            <button class="btn" onclick={newCode} disabled={busy}>New code</button>
          </div>
          <p class="help">Share it only with your class. If it gets out, make a new one.</p>

          <p class="label" style="margin-top: 16px">Link another class</p>
          {#if madeLink}
            <p class="code">{spaced(madeLink)}</p>
            <p class="help">Give this to the other class's leader. It works once, within a day. Linked classes see class totals only, never names.</p>
          {:else}
            <button class="btn" onclick={makeLink} disabled={busy}>Make a link code</button>
          {/if}
          <form onsubmit={link} class="row">
            <input aria-label="Link code from another class" bind:value={linkCode} placeholder="Their link code" maxlength="13" autocomplete="off" autocapitalize="characters" spellcheck="false" required />
            <button class="btn" type="submit" disabled={busy}>Link</button>
          </form>
          {#if teachers}
            <p class="label" style="margin-top: 16px">Add an instructor</p>
            {#if madeTeach}
              <p class="code">{spaced(madeTeach)}</p>
              <p class="help">Give this only to your instructor. It works once, within a day. They'll see each member's study totals, not their answers.</p>
            {:else}
              <button class="btn" onclick={makeTeach} disabled={busy}>Make an instructor code</button>
            {/if}
          {/if}
        </div>
      {/if}

      <div class="row"><button class="btn danger" onclick={leave} disabled={busy}>{cls.owner ? 'Delete this class' : 'Leave this class'}</button></div>
    {:else}
      <p class="notice">You are not in a class yet.</p>
    {/if}

    <h2 class="menuhead">Join a class</h2>
    <form onsubmit={join} class="row">
      <input aria-label="Join code" bind:value={code} placeholder="10 character code" maxlength="13" autocomplete="off" autocapitalize="characters" spellcheck="false" required />
      <button class="btn primary" type="submit" disabled={busy}>Join</button>
    </form>

    <h2 class="menuhead">Start a class</h2>
    <form onsubmit={create} class="row">
      <input aria-label="Class name" bind:value={name} placeholder="Class name" minlength="2" maxlength="30" required />
      <button class="btn" type="submit" disabled={busy}>Make class</button>
    </form>
    <p class="help">Classmates see only your display name, avatar and XP this week. If your class has an instructor, they also see your study totals, not your answers. You can leave at any time, and deleting your account removes you from every class.</p>
    <p><a href="#/teach">I'm an instructor</a></p>
  {/if}
{/if}

<style>
  .lb { list-style: none; margin: 0; padding: 0; border: var(--rule); border-radius: var(--r); background: var(--sheet); overflow: hidden; }
  .lb li { display: flex; align-items: center; gap: 12px; margin: 0; padding: 10px 14px; min-height: 56px; }
  .lb li + li { border-top: 1px solid var(--line); }
  .lb li.me { background: var(--gold-tint); }
  .pos { width: 1.5em; font-weight: 700; color: var(--ink-2); font-variant-numeric: tabular-nums; }
  .nm { flex: 1; min-width: 0; }
  .nm b { display: block; font-weight: 600; overflow-wrap: anywhere; }
  .nm small { color: var(--ink-2); font-size: 0.8125rem; }
  .pts { font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .code { margin: 4px 0 8px; font-size: 1.5rem; font-weight: 700; letter-spacing: 0.12em; font-variant-numeric: tabular-nums; }
  .runbox { border: var(--rule); border-radius: var(--r); background: var(--sheet); padding: 14px; }
  form.row input { flex: 1; min-width: 0; min-height: 44px; }
  .lbskel { height: 56px; margin-top: 8px; border-radius: var(--r); background: var(--fill); animation: pulse 1.2s ease-in-out infinite; }
  @keyframes pulse { 50% { opacity: 0.5; } }
</style>
