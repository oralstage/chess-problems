/**
 * The lichess tablebase: every position of seven pieces or fewer, solved.
 *
 * A study's recorded solution stops where its composer thought the rest was
 * known -- a piece is trapped, a pawn runs through, the ending is in the
 * books -- and to a solver who does not know the books the final position
 * looks like nothing. The tablebase says what it is (won, drawn, in how
 * many moves) and plays it out to mate, move by move, so the arrows can
 * walk it.
 *
 * One public endpoint, no key, called from the browser after the solve.
 * Results are kept per position so a re-render or a Try again does not ask
 * twice.
 */
import { Chess } from 'chess.js';

export interface TablebaseVerdict {
  /** Who wins from this position, or null for a draw. */
  winner: 'w' | 'b' | null;
  /** Full moves to mate when the tablebase knows it exactly (five pieces or
   *  fewer); otherwise null. */
  mateIn: number | null;
  /** The line to the end, in SAN, from the position asked about. Empty for
   *  a draw. */
  line: string[];
}

const BASE = 'https://tablebase.lichess.ovh/standard';
const MAX_PIECES = 7;
const cache = new Map<string, Promise<TablebaseVerdict | null>>();

export function pieceCountOf(fen: string): number {
  return (fen.split(' ')[0].match(/[prnbqkPRNBQK]/g) || []).length;
}

/** Is this a position the tablebase can answer, and one worth asking about
 *  (not already over)? */
export function tablebaseApplies(fen: string): boolean {
  if (pieceCountOf(fen) > MAX_PIECES) return false;
  try {
    const c = new Chess(fen);
    return !c.isCheckmate() && !c.isStalemate();
  } catch { return false; }
}

async function getJson(url: string): Promise<Record<string, unknown> | null> {
  const r = await fetch(url);
  if (!r.ok) return null;
  return r.json() as Promise<Record<string, unknown>>;
}

export function tablebaseVerdict(fen: string): Promise<TablebaseVerdict | null> {
  const key = fen.split(' ').slice(0, 4).join(' ');
  const hit = cache.get(key);
  if (hit) return hit;
  const p = (async (): Promise<TablebaseVerdict | null> => {
    const q = encodeURIComponent(fen.replace(/ /g, '_'));
    const main = await getJson(`${BASE}?fen=${q}`);
    if (!main || typeof main.category !== 'string') return null;
    const toMove = fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const other = toMove === 'w' ? 'b' : 'w';
    const cat = main.category as string;
    if (cat === 'draw') return { winner: null, mateIn: null, line: [] };
    if (cat !== 'win' && cat !== 'loss') return null;
    const winner = cat === 'win' ? toMove : other;
    const dtm = typeof main.dtm === 'number' ? Math.abs(main.dtm) : null;
    const ml = await getJson(`${BASE}/mainline?fen=${q}`);
    const line = ml && Array.isArray(ml.mainline)
      ? (ml.mainline as { san: string }[]).map(m => m.san)
      : [];
    // dtm is in plies; the mating side's move count is what a solver reads.
    return { winner, mateIn: dtm != null ? Math.ceil(dtm / 2) : null, line };
  })().catch(() => null);
  cache.set(key, p);
  return p;
}
