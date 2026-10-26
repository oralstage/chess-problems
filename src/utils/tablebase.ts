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

/** How a draw holds, as far as following the tablebase's moves shows. */
export type DrawKind = 'stalemate' | 'insufficient' | 'perpetual' | 'repetition' | 'fifty' | 'held';

export interface TablebaseVerdict {
  /** Who wins from this position, or null for a draw. */
  winner: 'w' | 'b' | null;
  /** Full moves to mate when the tablebase knows it exactly (five pieces or
   *  fewer); otherwise null. */
  mateIn: number | null;
  /** The line from the position asked about: to mate for a win; for a draw,
   *  the tablebase's moves followed until the draw shows itself (stalemate,
   *  bare kings, a repetition) or a dozen plies pass. */
  line: string[];
  /** For a draw, what the line showed. */
  draw?: DrawKind;
}

export interface TablebaseProbe {
  /** 'win' | 'draw' | 'loss', for the side to move. A win the fifty-move
   *  rule takes away (lichess's "cursed-win") counts as a draw here, and
   *  says so in `fifty`. */
  category: 'win' | 'draw' | 'loss';
  fifty?: boolean;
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

/** A position the board itself can judge -- the game is over on it -- so
 *  no tablebase is needed: stalemate, or too little material to mate. Null
 *  for anything still in play. */
export function localVerdict(fen: string): TablebaseVerdict | null {
  try {
    const c = new Chess(fen);
    if (c.isStalemate()) return { winner: null, mateIn: null, line: [], draw: 'stalemate' };
    if (c.isInsufficientMaterial()) return { winner: null, mateIn: null, line: [], draw: 'insufficient' };
  } catch { /* not a position */ }
  return null;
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
    const raw = main.category as string;
    const fifty = raw === 'cursed-win' || raw === 'blessed-loss';
    const cat = fifty ? 'draw' : raw;
    if (cat !== 'win' && cat !== 'draw' && cat !== 'loss') return null;
    const moves = Array.isArray(main.moves)
      ? (main.moves as { san: string; category: string; dtm: number | null }[]).map(m => ({ san: m.san, category: m.category, dtm: typeof m.dtm === 'number' ? m.dtm : null }))
      : [];
    return { category: cat, fifty, dtm: typeof main.dtm === 'number' ? Math.abs(main.dtm) : null, moves };
  })().catch(() => null);
  probes.set(key, p);
  return p;
}

/** The tablebase gives a drawn position no line, so the draw is followed
 *  here: the top-ranked move for each side in turn, a probe a ply, until
 *  the board shows how it holds -- stalemate, bare kings, a position seen
 *  again (a perpetual when one side checked all the way) -- or a dozen
 *  plies pass, after which it is a draw the tablebase holds and the line
 *  does not explain (a fortress, a theoretical ending). */
const DRAW_PLIES = 12;
async function followDraw(fen: string, first: TablebaseProbe): Promise<TablebaseVerdict> {
  if (first.fifty) return { winner: null, mateIn: null, line: [], draw: 'fifty' };
  const chess = new Chess(fen);
  const seen = new Map<string, number>();
  const key = (c: Chess) => c.fen().split(' ').slice(0, 4).join(' ');
  seen.set(key(chess), 1);
  const line: string[] = [];
  let probe: TablebaseProbe | null = first;
  // A perpetual is one side's checks; either side may be the one, so each
  // parity of plies is watched on its own.
  const checksAll = [true, true];
  for (let ply = 0; ply < DRAW_PLIES && probe; ply++) {
    const san = probe.moves.find(m => m.category === 'draw' || m.category === 'blessed-loss' || m.category === 'cursed-win')?.san;
    if (!san) break;
    let mv;
    try { mv = chess.move(san); } catch { break; }
    if (!mv) break;
    line.push(mv.san);
    if (!mv.san.includes('+')) checksAll[ply % 2] = false;
    if (chess.isStalemate()) return { winner: null, mateIn: null, line, draw: 'stalemate' };
    if (chess.isInsufficientMaterial()) return { winner: null, mateIn: null, line, draw: 'insufficient' };
    const k = key(chess);
    const n = (seen.get(k) || 0) + 1;
    seen.set(k, n);
    if (n >= 2) return { winner: null, mateIn: null, line, draw: checksAll[0] || checksAll[1] ? 'perpetual' : 'repetition' };
    probe = await tablebaseProbe(chess.fen());
  }
  return { winner: null, mateIn: null, line, draw: 'held' };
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
    if (probe.category === 'draw') return followDraw(fen, probe);
    const winner = probe.category === 'win' ? toMove : other;
    const dtm = probe.dtm;
    const ml = await getJson(`${BASE}/mainline?fen=${encodeURIComponent(fen.replace(/ /g, '_'))}`);
    const line = ml && Array.isArray(ml.mainline)
      ? (ml.mainline as { san: string }[]).map(m => m.san)
      : [];
    // dtm is in plies; the mating side's move count is what a solver reads.
    // (Kept for the free-play note; the ending note quotes no count, since
    // the line above is the shortest to the next capture, not the best
    // defence, and following that is a request a ply -- 72 for one study.)
    return { winner, mateIn: dtm != null ? Math.ceil(dtm / 2) : null, line };
  })().catch(() => null);
  cache.set(key, p);
  return p;
}
