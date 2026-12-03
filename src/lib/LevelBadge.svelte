<script lang="ts">
  // A level's badge: chevrons up and rockers down in the tier's metal, on a navy tile. Drawn for this app.
  import { badgeOf } from './levelBadge';
  let { level, size = 44 }: { level: number; size?: number } = $props();
  const b = $derived(badgeOf(level));
  // Marks stack top to bottom, closer together once there are many, centred on the tile.
  const n = $derived(b.chevrons + b.rockers);
  const g = $derived(n > 4 ? 4.6 : 6);
  const top = $derived(24 - ((n - 1) * g + 6) / 2);
  const y = (i: number) => top + i * g;
</script>

<svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style="flex: none">
  <rect width="48" height="48" rx="13" fill="#16324f" />
  {#if b.chevrons === 0}
    <path d="M24 17l6 7-6 7-6-7z" fill={b.color} />
  {:else}
    {#each { length: b.chevrons } as _, i}
      <path d="M11 {y(i) + 6}L24 {y(i)}L37 {y(i) + 6}" fill="none" stroke={b.color} stroke-width={n > 4 ? 3 : 3.5} stroke-linejoin="round" />
    {/each}
    {#each { length: b.rockers } as _, i}
      <path d="M11 {y(b.chevrons + i)}Q24 {y(b.chevrons + i) + 7} 37 {y(b.chevrons + i)}" fill="none" stroke={b.color} stroke-width={n > 4 ? 3 : 3.5} stroke-linecap="round" />
    {/each}
  {/if}
</svg>
