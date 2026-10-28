/* Ask before Give Up in every mode, and in rated play before the first move
   as well, while the rating is still at stake. For the solver who thinks on
   the analysis board and now and then plays a move on the real board without
   noticing, or presses Give Up reaching for Analysis board beside it -- a
   Give Up shows the solution, which cannot be unseen. Off by default:
   everyone else keeps the board as it is. One setting for every mode and
   pool, since the slip is not about the genre. */
const KEY = 'cp-ask-before';
export function loadAskBefore(): boolean {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}
export function saveAskBefore(on: boolean): void {
  try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* no localStorage */ }
}
