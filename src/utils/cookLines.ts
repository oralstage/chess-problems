import type { ChessProblem, SolutionNode } from '../types';
import { COOK_LINE_IDS } from '../data/cookLineIds';
import { parseSolution } from '../services/solutionParser';
import { keyPlays } from './duplex';

/**
 * Cooked direct mates whose YACPDB solution gives one key, where Popeye finds
 * another (scripts/build-cook-lines.ts, public/cook-lines/<id>.txt). The
 * other key's lines are added to the tree the solver plays against as cook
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
  p._popeyeCooks = roots.map(r => r.moveSan);
}

/** Two or more first moves the board accepts: the cook mark is shown before
 *  the solve only then, so that a solver who takes it to mean "either move
 *  will do" is never marked wrong for it. */
export function acceptsTwoKeys(p: ChessProblem): boolean {
  return new Set(p.solutionTree.filter(n => n.color === 'w' && keyPlays(p.fen, n)).map(n => n.moveSan.replace(/[+#!?]/g, ''))).size >= 2;
}

/** The composer's key when the solver's first move was one of Popeye's cooks;
 *  null otherwise (and when YACPDB records no key to name). */
export function solvedByPopeyeCook(p: ChessProblem, firstMove: string | undefined): { played: string; intended: string } | null {
  if (!firstMove || !p._popeyeCooks?.length) return null;
  const strip = (s: string) => s.replace(/[+#!?]/g, '');
  if (!p._popeyeCooks.some(k => strip(k) === strip(firstMove))) return null;
  const intended = p.solutionTree.find(n => n.color === 'w' && !n.isCook);
  return intended ? { played: firstMove, intended: intended.moveSan } : null;
}
