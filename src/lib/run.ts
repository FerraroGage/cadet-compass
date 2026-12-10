// An unfinished quiz: kept on this device so closing the app does not lose it, and so leaving it
// by a mis-tap or the back gesture asks first. Only the latest one is kept, for a day.
const KEY = 'cc-run';
export interface Run { hash: string; label: string; at: number; data: unknown }

/** Set while a quiz is in progress; App asks before any navigation away from it. */
export const leave = { msg: '' };

export const saveRun = (r: Run) => { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* storage full or blocked: resume is a nicety */ } };
export const clearRun = () => localStorage.removeItem(KEY);
export function lastRun(): Run | null {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Run | null;
    return r && typeof r.hash === 'string' && Date.now() - r.at < 864e5 ? r : null;
  } catch { return null; }
}
