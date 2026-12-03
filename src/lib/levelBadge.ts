/** What a level's badge shows. Each tier is 8 levels: plain, then 1 to 3 chevrons, then 3 chevrons over 1 to 4
 *  rockers. After 3 up and 4 down the next tier starts again in a new metal. Past Gold the badge stays Gold. */
export const TIERS = [
  { name: '', color: '#f2ebd3' },
  { name: 'Bronze', color: '#cd7f32' },
  { name: 'Silver', color: '#c9ced6' },
  { name: 'Gold', color: '#e8b923' },
] as const;
const PER_TIER = 8;

export function badgeOf(level: number) {
  const n = Math.max(1, Math.floor(level)) - 1;
  const tier = Math.min(Math.floor(n / PER_TIER), TIERS.length - 1);
  const step = n >= TIERS.length * PER_TIER ? PER_TIER - 1 : n % PER_TIER;
  return { chevrons: Math.min(step, 3), rockers: Math.max(0, step - 3), tier, metal: TIERS[tier].name, color: TIERS[tier].color };
}

/** "Bronze, 3 up 1 down" style description, for screen readers and captions. */
export function badgeText(level: number) {
  const b = badgeOf(level);
  const marks = b.chevrons === 0 ? 'no chevrons' : b.rockers ? `${b.chevrons} up ${b.rockers} down` : `${b.chevrons} ${b.chevrons === 1 ? 'chevron' : 'chevrons'}`;
  return b.metal ? `${b.metal}, ${marks}` : marks;
}
