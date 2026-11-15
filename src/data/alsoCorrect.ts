/**
 * Moves the source's solution leaves out that do what the stipulation asks,
 * found from a player's report and proved by a program. Each is added to the
 * solution tree beside the recorded move, so the solver who plays it is right
 * and the solution lists it, marked as an addition.
 *
 * Only proofs go in (Popeye for a forced mate; the tablebase already judges
 * studies of seven men or fewer on its own). `after` is the line that leads
 * to the position, in the tree's own short notation; `move` is written the
 * long way so the board square is not in doubt.
 */
import type { SolutionNode } from '../types';

interface AlsoCorrect { after: string[]; from: string; to: string; san: string; note: string }

export const ALSO_CORRECT: Record<number, AlsoCorrect[]> = {
  // Report 30 (2026-10-26). After 1.f7 Rh8 the record has 2.Bxc5 only.
  // Popeye 4.65, 2026-11-15: from that position (8 men) 2.Bh2+ is the key of
  // a mate in five; Stockfish agrees and gives 2.Bxc5 +6.7.
  276080: [{ after: ['f7', 'Rh8'], from: 'g1', to: 'h2', san: 'Bh2+', note: 'also wins — a forced mate in five, checked with Popeye' }],
};

const bare = (san: string) => san.replace(/[+#!?]/g, '');

/** Add a problem's extra moves to its freshly parsed tree, in place. */
export function addAlsoCorrect(id: number, roots: SolutionNode[]): void {
  for (const extra of ALSO_CORRECT[id] ?? []) {
    let level = roots;
    let parent: SolutionNode | undefined;
    for (const san of extra.after) {
      parent = level.find(n => !n.isThreat && bare(n.moveSan) === bare(san));
      if (!parent) break;
      level = parent.children;
    }
    if (!parent || level.some(n => bare(n.moveSan) === bare(extra.san))) continue;
    level.push({
      move: extra.san, moveUci: extra.from + extra.to, moveSan: extra.san,
      isKey: false, isTry: false, isThreat: false, isMate: extra.san.includes('#'), isCheck: /[+#]/.test(extra.san),
      annotation: extra.note, children: [], color: parent.color === 'w' ? 'b' : 'w',
      moveNum: level.find(n => !n.isThreat)?.moveNum ?? null,
    });
  }
}
