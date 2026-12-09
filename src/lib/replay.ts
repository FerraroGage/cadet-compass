/** Starts the current screen over without reloading the page: the address gets a new round number, so the
 *  screen is built again, and the history entry is replaced, so Back still leaves the game. */
export function replay() {
  const [path, query = ''] = location.hash.split('?');
  const q = new URLSearchParams(query);
  q.set('round', String((Number(q.get('round')) || 0) + 1));
  location.replace(`${path}?${q}`);
}
