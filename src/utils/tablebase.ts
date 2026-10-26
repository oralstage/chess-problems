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

export interface TablebaseProbe {
  /** 'win' | 'draw' | 'loss', for the side to move. */
  category: 'win' | 'draw' | 'loss';
  /** Plies to mate when known exactly (five pieces or fewer). */
  dtm: number | null;
  /** The legal moves, best first as the tablebase ranks them. */
  moves: { san: string; category: string; dtm: number | null }[];
}

const BASE = 'https://tablebase.lichess.ovh/standard';
const MAX_PIECES = 7;
const cache = new Map<string, Promise<TablebaseVerdict | null>>();
const probes = new Map<string, Promise<TablebaseProbe | null>>();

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

const keyOf = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

/** What the tablebase says of one position: result, plies to mate, and the
 *  moves ranked. One request, kept. */
export function tablebaseProbe(fen: string): Promise<TablebaseProbe | null> {
  const key = keyOf(fen);
  const hit = probes.get(key);
  if (hit) return hit;
  const p = (async (): Promise<TablebaseProbe | null> => {
    const main = await getJson(`${BASE}?fen=${encodeURIComponent(fen.replace(/ /g, '_'))}`);
    if (!main || typeof main.category !== 'string') return null;
    const cat = main.category as string;
    if (cat !== 'win' && cat !== 'draw' && cat !== 'loss') return null;
    const moves = Array.isArray(main.moves)
      ? (main.moves as { san: string; category: string; dtm: number | null }[]).map(m => ({ san: m.san, category: m.category, dtm: typeof m.dtm === 'number' ? m.dtm : null }))
      : [];
    return { category: cat, dtm: typeof main.dtm === 'number' ? Math.abs(main.dtm) : null, moves };
  })().catch(() => null);
  probes.set(key, p);
  return p;
}

export function tablebaseVerdict(fen: string): Promise<TablebaseVerdict | null> {
  const key = keyOf(fen);
  const hit = cache.get(key);
  if (hit) return hit;
  const p = (async (): Promise<TablebaseVerdict | null> => {
    const probe = await tablebaseProbe(fen);
    if (!probe) return null;
    const toMove = fen.split(' ')[1] === 'b' ? 'b' : 'w';
    const other = toMove === 'w' ? 'b' : 'w';
    if (probe.category === 'draw') return { winner: null, mateIn: null, line: [] };
    const winner = probe.category === 'win' ? toMove : other;
    const dtm = probe.dtm;
    const ml = await getJson(`${BASE}/mainline?fen=${encodeURIComponent(fen.replace(/ /g, '_'))}`);
    const line = ml && Array.isArray(ml.mainline)
      ? (ml.mainline as { san: string }[]).map(m => m.san)
      : [];
    // dtm is in plies; the mating side's move count is what a solver reads.
    return { winner, mateIn: dtm != null ? Math.ceil(dtm / 2) : null, line };
  })().catch(() => null);
  cache.set(key, p);
  return p;
}
