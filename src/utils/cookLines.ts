import { Chess } from 'chess.js';
import type { ChessProblem, SolutionNode } from '../types';
import { COOK_LINE_IDS } from '../data/cookLineIds';
import { WRITTEN_KEYS } from '../data/writtenKeys';
import { parseSolution } from '../services/solutionParser';
import { keyPlays } from './duplex';
import { fixCastlingRights } from './castlingRights';

/**
 * Cooked direct mates whose YACPDB solution gives one key, where Popeye finds
 * another (scripts/build-cook-lines.ts, public/cook-lines/<id>.txt). The
 * other key's main line (one defence at each turn) is added to the tree the solver plays against as cook
 * lines (isCook): played to the end with Black defending, and counted solved,
 * while YACPDB's solution -- the composer's intention -- stays as it is and
 * is what the solution panel shows. Fetched only for these problems, from a
 * static file (no D1). Any failure leaves the problem as it was.
 */
export async function addPopeyeCooks(p: ChessProblem): Promise<void> {
  if (p.genre !== 'direct' || !COOK_LINE_IDS.has(p.id)) return;
  // Once per tree: a problem restored from the browser's cache keeps
  // _popeyeCooks but has its tree rebuilt, so the tree is what is asked.
  if (p.solutionTree.some(n => n.isCook && p._popeyeCooks?.includes(n.moveSan))) return;
  let text = '';
  try {
    const res = await fetch(`/cook-lines/${p.id}.txt`);
    if (!res.ok) return;
    text = await res.text();
  } catch { return; }
  let roots: SolutionNode[];
  try { roots = parseSolution(text, 'w').filter(n => n.color === 'w'); } catch { return; }
  if (roots.length === 0) return;
  const mark = (n: SolutionNode): void => { n.isCook = true; n.children.forEach(mark); };
  roots.forEach(mark);
  p.solutionTree = [...p.solutionTree, ...roots];
  // A cook that castles (452724's key is 1.0-0-0) needs the right on the
  // board, which the site otherwise gives only for castling YACPDB writes.
  // Castling stands unless it can be proved impossible (Codex, art. 16).
  if (/0-0/.test(text)) p.fen = fixCastlingRights(p.fen, text);
  p._popeyeCooks = roots.map(r => r.moveSan);
}

/** Two or more first moves the board accepts: the cook mark is shown before
 *  the solve only then, so that a solver who takes it to mean "either move
 *  will do" is never marked wrong for it. */
export function acceptsTwoKeys(p: ChessProblem): boolean {
  return new Set(p.solutionTree.filter(n => n.color === 'w' && keyPlays(p.fen, n)).map(n => n.moveSan.replace(/[+#!?]/g, ''))).size >= 2;
}

/** The composer's key when the solver's first move was one of Popeye's cooks;
 *  null otherwise (and when YACPDB records no key to name). Compared by the
 *  squares moved, not the writing: the board writes "Nfd3+" and "O-O-O" where
 *  the cook line has "Nd3+" and "0-0-0". */
export function solvedByPopeyeCook(p: ChessProblem, firstMove: string | undefined): { played: string; intended: string } | null {
  if (!firstMove || !p._popeyeCooks?.length) return null;
  const squares = (move: () => { from: string; to: string } | null): string | null => {
    try { const m = move(); return m ? m.from + m.to : null; } catch { return null; }
  };
  const played = squares(() => new Chess(p.fen).move(firstMove));
  if (!played) return null;
  const cookRoots = p.solutionTree.filter(n => n.color === 'w' && n.isCook && p._popeyeCooks!.includes(n.moveSan));
  const hit = cookRoots.some(n => {
    const m = n.moveUci.match(/^([a-h][1-8])([a-h][1-8])/);
    if (m) return m[1] + m[2] === played;
    return squares(() => new Chess(p.fen).move(n.moveSan.replace(/[!?]/g, '').replace(/0/g, 'O'))) === played;
  });
  if (!hit) return null;
  // YACPDB's own first move, even where YACPDB marks it a cook itself (D452724).
  const intended = p.solutionTree.find(n => n.color === 'w' && !cookRoots.includes(n));
  return intended ? { played: firstMove, intended: intended.moveSan } : null;
}

/**
 * First moves YACPDB writes without "!" (or with "?") that Popeye shows are
 * keys (src/data/writtenKeys.ts, made by build-cook-lines.ts): marked keys
 * here, before the key filter, so the board accepts them and the solution
 * panel shows YACPDB's own line for them. D452724 writes the composer's
 * castling key "1.0-0-0" bare beside "1.Sc5*d7 !{(Cook)}", and only the cook
 * was offered. Which of them is the composer's the site does not say.
 */
export function markWrittenKeys(p: ChessProblem, nodes: SolutionNode[]): void {
  const wanted = WRITTEN_KEYS[p.id];
  if (!wanted) return;
  const fen = fixCastlingRights(p.fen, p.solutionText);
  for (const n of nodes) {
    if (n.color !== 'w') continue;
    const m = n.moveUci.match(/^([a-h][1-8])([a-h][1-8])([qrbn]?)/);
    let sq: string | null = m ? m[1] + m[2] + m[3] : null;
    if (!sq) {
      try { const x = new Chess(fen).move(n.moveSan.replace(/[!?]/g, '').replace(/0/g, 'O')); sq = x ? x.from + x.to + (x.promotion ?? '') : null; } catch { sq = null; }
    }
    if (sq && wanted.includes(sq)) { n.isKey = true; n.isTry = false; }
  }
}
