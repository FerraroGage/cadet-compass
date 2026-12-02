<script module lang="ts">
  let last: 'enlisted' | 'officer' = 'enlisted'; // kept while switching service, which rebuilds the screen
</script>

<script lang="ts">
  // Rank Study: a rank chart by service and pay grade, junior first, with the ways to study it on top.
  // Each branch studies its own cadet ranks and the services in STUDY.
  import { RANKS, SERVICE_NAMES, STUDY, type Service } from '../lib/rankArt';
  import { app, facts } from '../lib/store.svelte';
  import RankInsignia from '../lib/RankInsignia.svelte';
  import Icon from '../lib/Icon.svelte';

  let { tab = 'cadet' }: { tab?: string } = $props();
  const SHORT: Record<string, string> = { usmc: 'Marines', navy: 'Navy', army: 'Army', usaf: 'Air Force', ussf: 'Space Force', uscg: 'Coast Guard' };
  const branch = app.profile?.branch || 'usmc';
  const study = STUDY[branch] ?? STUDY.usmc;
  const TABS = [['cadet', 'Cadet'], ...study.services.map((s) => [s, SHORT[s]]), ...(study.services.length > 1 ? [['compare', 'Compare']] : [])];
  // svelte-ignore state_referenced_locally (the screen is rebuilt whenever the address changes)
  const view = TABS.some(([id]) => id === tab) ? tab : 'cadet';
  let kind = $state(last);
  $effect(() => { last = kind; });
  const art = (view === 'cadet' ? study.cadet : view) as Service;
  const services = view === 'compare' ? study.services : [art];
  /** Pay grades, junior first, each with the ranks of every service shown. Cadet ranks have no pay grade: one group. */
  const groups = $derived.by(() => {
    const all = services.map((s) => Object.entries(RANKS[s][kind]).map(([name, [art, abbr, pg]]) => ({ s, name, art, abbr, pg })));
    return [...new Set(all.flat().map((r) => r.pg))].map((pg) => ({ pg, cols: all.map((rs) => rs.filter((r) => r.pg === pg)) }));
  });
  const topic = view === 'compare' ? '' : view === 'cadet' ? 'Cadet insignia' : `${SERVICE_NAMES[view]} insignia`;
  const quiz = `#/train/quiz?module=ranks${topic ? '&topic=' + encodeURIComponent(topic) : ''}&n=10`;
  // Where the chart's ranks come from: the service's rank list, else its insignia facts.
  const src = view === 'compare' ? study.services[0] : art;
  const source = facts().find((f) => f.group === `rank-${src}-enlisted`) ?? facts().find((f) => f.group?.startsWith(`ins-${src}-`));
  /** Navy-style collar pins for officers are tall, so their rows get more room. */
  const tall = (s: Service) => (s === 'navy' || s === 'uscg') && kind === 'officer';
</script>

<h1>Rank study</h1>
<nav class="tabs" aria-label="Rank set">
  {#each TABS as [id, name]}<a href="#/ranks/{id}" aria-current={view === id ? 'page' : undefined}>{name}</a>{/each}
</nav>
<div class="seg" role="group" aria-label="Enlisted or officer">
  <i class:right={kind === 'officer'}></i>
  <button aria-pressed={kind === 'enlisted'} onclick={() => (kind = 'enlisted')}>Enlisted</button>
  <button aria-pressed={kind === 'officer'} onclick={() => (kind = 'officer')}>Officer</button>
</div>

<div class="quick">
  <a href={quiz}><Icon name="quiz" /><span>Quiz</span></a>
  <a href="#/cards/ranks"><Icon name="cards" /><span>Cards</span></a>
  {#if view !== 'compare'}<a href="#/train/order/ranks?set={art}-{kind}"><Icon name="order" /><span>Order</span></a>{/if}
  <a href="#/train/speed?module=ranks"><Icon name="speed" /><span>Speed</span></a>
</div>

{#key kind}
  <div class="chart" class:two={view === 'compare'}>
    {#if view === 'compare'}<div class="heads">{#each study.services as s}<b>{SERVICE_NAMES[s]}</b>{/each}</div>{/if}
    {#each groups as g, i (g.pg)}
      <section style="animation-delay: {Math.min(i, 8) * 35}ms" aria-label={g.pg || 'Cadet ranks'}>
        {#if g.pg}<h2 class="menuhead">{g.pg}</h2>{/if}
        <div class="cols">
          {#each g.cols as col}
            <ul>
              {#each col as r (r.s + r.name)}
                <li class:wide={view !== 'compare' && tall(r.s)}>
                  {#if r.art}<RankInsignia rank={r.name} service={r.s} size={view === 'compare' ? 72 : tall(r.s) ? 96 : 68} />{:else}<span class="none">No insignia</span>{/if}
                  <span class="nm"><b>{r.name}</b>{#if r.abbr}<small>{r.abbr}</small>{/if}</span>
                </li>
              {/each}
            </ul>
          {/each}
        </div>
      </section>
    {/each}
  </div>
{/key}

<p class="help">
  {#if view === 'cadet' && art === 'cadet'}Cadet insignia are shown as collar pins: black for enlisted, silver for officers.
  {:else if view === 'cadet' && branch === 'ussf'}Space Force JROTC follows the Air Force JROTC uniform supplement, so these are the Air Force JROTC cadet grades. Your unit may use other titles.
  {:else if view === 'cadet'}Cadet insignia as your program's manual describes them.
  {:else}Junior ranks first. Ranks in the same box share a pay grade.{/if}
  Your instructor's guidance comes first.
</p>
{#if source && art !== 'cadet'}<p class="cite">Ranks{view === 'cadet' ? '' : ' and pay grades'}: <a href={source.source.url} target="_blank" rel="noopener noreferrer">{source.source.title}</a>. Pictures: <a href="#/settings/legal">credits</a>.</p>
{:else}<p class="cite">Pictures: <a href="#/settings/legal">credits</a>.</p>{/if}

<style>
  .tabs { gap: 6px; }
  .tabs a { padding: 0 11px; font-size: 0.875rem; }
  .quick { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: var(--u); margin-top: calc(var(--u) * 1.5); }
  .quick a { display: grid; justify-items: center; gap: 4px; padding: calc(var(--u) * 1.25) 4px; border-radius: var(--r); background: color-mix(in srgb, var(--branch) 10%, var(--sheet)); color: var(--ink); font-size: 0.8125rem; font-weight: 600; text-decoration: none; }
  .quick a :global(svg) { color: var(--accent); }
  .quick a:active { transform: scale(0.96); }

  /* The chart: a pay grade tab on top of a bordered box, one row per rank */
  .chart { margin-top: calc(var(--u) * 2); }
  .chart section { margin-top: calc(var(--u) * 1.5); animation: rise 0.35s var(--soft) backwards; }
  .cols { border: var(--rule); border-radius: var(--r); background: var(--sheet); overflow: hidden; }
  .chart .menuhead { margin-top: 0; }
  .chart h2 + .cols { border-top-left-radius: 0; }
  .chart ul { list-style: none; margin: 0; padding: 0; }
  .chart li { display: flex; align-items: center; gap: calc(var(--u) * 2); margin: 0; padding: calc(var(--u) * 1.25) calc(var(--u) * 1.5); min-height: 84px; }
  .chart li + li { border-top: 1px solid var(--line); }
  .nm b { display: block; font-weight: 600; line-height: 1.25; }
  .nm small { color: var(--ink-2); font-size: 0.875rem; }
  .none { flex: none; display: grid; place-items: center; width: 68px; height: 68px; border: 1.5px dashed var(--line); border-radius: 14px; color: var(--ink-2); font-size: 0.6875rem; line-height: 1.2; text-align: center; }
  .two .cols { display: grid; grid-template-columns: 1fr 1fr; }
  .two ul + ul { border-left: 1px solid var(--line); }
  .two li { flex-direction: column; gap: var(--u); text-align: center; font-size: 0.875rem; }
  .heads { display: grid; grid-template-columns: 1fr 1fr; text-align: center; }
  .wide { min-height: 112px; }
</style>
