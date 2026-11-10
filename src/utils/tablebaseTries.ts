import { Chess } from 'chess.js';
import type { ChessProblem, SolutionNode } from '../types';
import { TABLEBASE_TRIES } from '../data/tablebaseTries';
import { fixCastlingRights } from './castlingRights';
import { moveSanLenient } from './sanResolve';

/**
 * Study keys YACPDB marks as good ("!" / "$1") that the endgame tablebase says
 * fail the stipulation (E278715: "1. Rg3+ $1 1...Ke2 2. Rg2 Nf4+" in a draw,
 * where only 1.Kh2 draws). Checked once, offline, against the lichess
 * tablebase (scripts/build-tablebase-tries.ts); the site only reads the list.
 * Such a first move becomes a try: it is no longer accepted as a solution and
 * is shown with the tries.
 */
export function markTablebaseTries(p: ChessProblem, nodes: SolutionNode[]): void {
  const wrong = TABLEBASE_TRIES[p.id];
  if (!wrong) return;
  const fen = fixCastlingRights(p.fen, p.solutionText);
  for (const n of nodes) {
    if (n.color !== 'w') continue;
    const m = n.moveUci.match(/^([a-h][1-8])([a-h][1-8])([qrbn]?)/);
    let sq: string | null = m ? m[1] + m[2] + m[3] : null;
    if (!sq) {
      try {
        const x = moveSanLenient(new Chess(fen), n.moveSan.replace(/[!?]/g, '').replace(/0/g, 'O'));
        sq = x ? x.from + x.to + (x.promotion ?? '') : null;
      } catch { sq = null; }
    }
    if (sq && wrong.includes(sq)) { n.isKey = false; n.isTry = true; }
  }
}
