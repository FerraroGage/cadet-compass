// Tells a cadet when a newer study content version has arrived, so the weekly updates are not silent.
import type { ChangeEntry } from './bundle';

/**
 * The changelog entries a cadet has not seen yet that apply to their program.
 * `seen` 0 means a fresh install or a device that never opened What changed: nothing is "new" to them.
 */
export function unseenChanges(changelog: ChangeEntry[], seen: number, branch: string): ChangeEntry[] {
  if (!seen) return [];
  return changelog.filter((c) => c.version > seen && (c.branch === 'all' || c.branch === branch)).sort((a, b) => b.version - a.version);
}

/** One plain line for the banner, e.g. "3 changes to Marine Corps JROTC content since you last looked." */
export function updateLine(entries: ChangeEntry[], programName: string): string {
  const n = entries.reduce((sum, c) => sum + c.changes.length, 0);
  if (!n) return '';
  return `${n} ${n === 1 ? 'change' : 'changes'} to ${programName} content since you last looked.`;
}
