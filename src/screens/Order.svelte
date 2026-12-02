<script lang="ts">
  // Seniority Ladder, Rack Builder and Chain Builder are the same exercise on three lists:
  // put a handful of items back in their true order. Buttons move the rows, so it works with a keyboard and a screen reader.
  import { app, facts } from '../lib/store.svelte';
  import { shuffle } from '../lib/quiz';
  import Cite from '../lib/Cite.svelte';
  import Ribbon from '../lib/Ribbon.svelte';
  import RankInsignia from '../lib/RankInsignia.svelte';
  import { RANKS as CHARTS, SERVICE_NAMES, STUDY, isCadet, type Service } from '../lib/rankArt';

  let { which, set = null }: { which: string; set?: string | null } = $props();
  const all = facts();
  /** Items of these groups, in order: the groups in the order given, then each by its `order`. */
  const ordered = (...groups: string[]) => groups.flatMap((g) => all.filter((f) => f.group === g && f.order && f.confidence !== 'verify').sort((a, b) => a.order! - b.order!));
  const first = (...groups: string[]) => ordered(...groups)[0]?.id ?? '';
  const study = STUDY[app.profile?.branch || 'usmc'] ?? STUDY.usmc;
  /** A rank chart, senior first. Ranks that share a pay grade keep only the first, so every order is certain. */
  const chart = (s: Service, kind: 'enlisted' | 'officer') => {
    const seen = new Set<string>();
    return Object.entries(CHARTS[s][kind]).filter(([, [, , pg]]) => !pg || (!seen.has(pg) && !!seen.add(pg))).map(([n]) => n).reverse();
  };
  /** The first insignia or rank fact of a chart, to cite under the game. */
  const citeFor = (s: Service) => all.find((f) => f.group?.startsWith(`rank-${s}-`) || f.group?.startsWith(`ins-${s}-`))?.id ?? '';
  const GAMES: Record<string, { title: string; task: string; items: string[]; cite: string }> = {
    ranks: { title: 'Seniority Ladder', task: 'Put these cadet ranks in order, senior at the top.', items: [...chart(study.cadet, 'officer'), ...chart(study.cadet, 'enlisted')], cite: study.cadet === 'cadet' ? 'usmc.ranks.bn-cdr' : citeFor(study.cadet) },
    ribbons: { title: 'Rack Builder', task: 'Put these ribbons in order of precedence, senior at the top.', items: ordered('ribbon').map((f) => f.a), cite: first('ribbon') },
    chain: { title: 'Chain Builder', task: 'Put these in chain of command order, from the top down.', items: ordered('position', 'chain').map((f) => f.a), cite: first('position', 'chain') },
  };
  // Rank Study sets, named service-kind: the ordered facts of the group where there are some, else the rank chart.
  // svelte-ignore state_referenced_locally (the screen is rebuilt whenever the address changes)
  const setName = set ?? '', ranksGame = which === 'ranks';
  const [setService, setKind] = setName.split('-') as [Service, 'enlisted' | 'officer'];
  const picked: [string, string[], string] | undefined = ranksGame && setService in CHARTS && (setKind === 'enlisted' || setKind === 'officer')
    ? [`${isCadet(setService) ? 'Cadet' : SERVICE_NAMES[setService]} ${setKind === 'officer' ? 'officers' : 'enlisted'}`,
       ordered(`rank-${setName}`).length ? ordered(`rank-${setName}`).map((f) => f.a) : chart(setService, setKind),
       first(`rank-${setName}`) || (setService === 'cadet' ? 'usmc.ranks.bn-cdr' : citeFor(setService))]
    : undefined;
  if (picked) GAMES.ranks = { title: picked[0] + ': put in order', task: 'Put these ranks in order, senior at the top.', items: picked[1], cite: picked[2] };
  // svelte-ignore state_referenced_locally (the screen is rebuilt whenever the address changes)
  const game = GAMES[which] ?? GAMES.ranks;
  const source = all.find((f) => f.id === game.cite);
  // Whose insignia to show: the set's service, or the branch's cadet ranks.
  // svelte-ignore state_referenced_locally
  const service = which === 'ranks' ? (picked ? setService : study.cadet) : undefined;
  const SIZE = 6;

  let rows = $state<string[]>([]);
  let checked = $state(false);
  let started = Date.now();
  let seconds = $state(0);
  const answer = $derived([...rows].sort((a, b) => game.items.indexOf(a) - game.items.indexOf(b)));
  const score = $derived(rows.filter((r, i) => r === answer[i]).length);

  function deal() {
    if (game.items.length < 4) { rows = []; return; } // no list for this branch; shuffling an empty list would never end
    const pick = shuffle(game.items).slice(0, SIZE);
    do rows = shuffle(pick); while (rows.every((r, i) => r === [...pick].sort((a, b) => game.items.indexOf(a) - game.items.indexOf(b))[i]));
    checked = false;
    started = Date.now();
  }
  deal();
  function move(i: number, by: number) {
    const j = i + by;
    if (j < 0 || j >= rows.length) return;
    [rows[i], rows[j]] = [rows[j], rows[i]];
  }
  function check() { seconds = Math.round((Date.now() - started) / 1000); checked = true; }
</script>

<h1>{game.title}</h1>
<p>{game.task}</p>

<table>
  <thead><tr><th class="num" scope="col">No.</th><th scope="col">Item</th><th scope="col">{checked ? 'Result' : 'Move'}</th></tr></thead>
  <tbody>
    {#each rows as r, i (r)}
      <tr>
        <td class="num">{i + 1}</td>
        <td>{#if which === 'ribbons'}<span class="ribcell"><Ribbon name={r} width={72} />{r}</span>{:else if service}<span class="ribcell"><RankInsignia rank={r} {service} size={48} />{r}</span>{:else}{r}{/if}{#if checked && r !== answer[i]}<p class="cite">Belongs at {answer.indexOf(r) + 1}</p>{/if}</td>
        <td style="white-space: nowrap; width: 1%">
          {#if checked}
            <span class="verdict {r === answer[i] ? 'good' : 'bad'}">{r === answer[i] ? 'Right' : 'Wrong'}</span>
          {:else}
            <button class="btn" style="padding: 0 12px" disabled={i === 0} onclick={() => move(i, -1)} aria-label="Move {r} up">Up</button>
            <button class="btn" style="padding: 0 12px" disabled={i === rows.length - 1} onclick={() => move(i, 1)} aria-label="Move {r} down">Down</button>
          {/if}
        </td>
      </tr>
    {/each}
  </tbody>
</table>

{#if checked}
  <p aria-live="polite" style="margin-top: 16px"><span class="num">{score}</span> of <span class="num">{rows.length}</span> in the right place, in <span class="num">{seconds}</span> seconds.</p>
  {#if source}<Cite fact={source} />{/if}
{/if}
<div class="row">
  {#if checked}<button class="btn primary" onclick={deal}>New round</button>{:else}<button class="btn primary" onclick={check}>Check order</button>{/if}
  <a class="btn" href="#/train">Training menu</a>
</div>

{#if game.items.length < 4}
  <p class="notice">This exercise needs a checked, ordered list for your branch, and there is not one yet.</p>
{/if}
