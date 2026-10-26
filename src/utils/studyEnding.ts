/**
 * A sentence on how a study's won ending is won, read off the tablebase's
 * line: what changes hands (a piece is lost, a pawn promotes), what is left
 * (king and rook against the bare king). No mate count: the tablebase's
 * line is its shortest to the next capture, not the best defence, and a
 * figure the moves contradict reads as wrong. Like the
 * commentary card, it says only what the data shows -- the line's events
 * and the material -- never why a piece is trapped: the Continuation shows
 * that on the board.
 */
import { Chess } from 'chess.js';
import type { TablebaseVerdict } from './tablebase';

const PIECE: Record<string, string> = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const ORDER = ['q', 'r', 'b', 'n', 'p'];

function side(c: 'w' | 'b'): string { return c === 'w' ? 'White' : 'Black'; }

/** "queen and two pawns" */
function listPieces(types: string[]): string {
  const counts = new Map<string, number>();
  for (const t of types) counts.set(t, (counts.get(t) || 0) + 1);
  const parts = ORDER.filter(t => counts.has(t)).map(t => {
    const n = counts.get(t)!;
    const name = PIECE[t];
    return n === 1 ? name : n === 2 ? `two ${name}s` : `${n} ${name}s`;
  });
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  return parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1];
}

function material(fen: string): { w: string[]; b: string[] } {
  const w: string[] = [], b: string[] = [];
  for (const ch of fen.split(' ')[0]) {
    if (!/[a-z]/i.test(ch) || ch.toLowerCase() === 'k') continue;
    (ch === ch.toUpperCase() ? w : b).push(ch.toLowerCase());
  }
  return { w, b };
}

const DRAW_TEXT: Record<NonNullable<TablebaseVerdict['draw']>, string> = {
  stalemate: 'Stalemate.',
  insufficient: 'Insufficient material: no mate is possible.',
  perpetual: 'Perpetual check.',
  repetition: 'Repetition.',
  fifty: 'Fifty-move rule: the win is there, but too long to claim.',
  held: 'Held with best play, says the tablebase.',
};

/** `stipulation` is the study's: "+" (White to win) or "=" (White to draw).
 *  The note speaks from White's side, the solver's. Where the tablebase
 *  contradicts the stipulation -- Black wins, or a win is only a draw --
 *  the study is unsound, and the note says so first instead of cheering a
 *  gain of material that is the solver's loss. */
export function studyEndingNote(fen: string, v: TablebaseVerdict, stipulation?: string, unsoundTag = false): string {
  // "Unsound" is YACPDB's word, said only where YACPDB marks the problem.
  // Elsewhere a result against the stipulation is stated plainly.
  if (!v.winner) {
    const draw = DRAW_TEXT[v.draw ?? 'held'];
    return stipulation === '+' ? `${unsoundTag ? 'Unsound: only' : 'Only'} a draw. ${draw}` : draw;
  }
  const winner = v.winner, loser = winner === 'w' ? 'b' : 'w';
  const unsound = winner === 'b' ? `${unsoundTag ? 'Unsound: ' : ''}Black wins. `
    : stipulation === '=' ? `${unsoundTag ? 'Unsound: ' : ''}White even wins. ` : '';
  const chess = new Chess(fen);
  type Event = { ply: number; kind: 'capture' | 'promotion'; piece: string; san: string };
  const events: Event[] = [];
  let mated = false;
  for (let i = 0; i < v.line.length; i++) {
    let mv;
    try { mv = chess.move(v.line[i]); } catch { break; }
    if (!mv) break;
    if (mv.color === winner && mv.captured) events.push({ ply: i, kind: 'capture', piece: PIECE[mv.captured], san: mv.san });
    else if (mv.color === winner && mv.promotion) events.push({ ply: i, kind: 'promotion', piece: PIECE[mv.promotion], san: mv.san });
  }
  mated = chess.isCheckmate();
  const sentences: string[] = [];
  const first = events[0];
  if (first) {
    // What is left once the line's last event has happened.
    const after = new Chess(fen);
    for (let i = 0; i <= events[events.length - 1].ply; i++) after.move(v.line[i]);
    const m = material(after.fen());
    const wm = winner === 'w' ? m.w : m.b, lm = winner === 'w' ? m.b : m.w;
    const taken = events.filter(e => e.kind === 'capture').map(e => e.piece);
    if (first.kind === 'capture') {
      // Everything the loser had goes (a rook rounding up two pawns): say
      // so as one; otherwise the first piece lost names the turn.
      const lead = unsound ? unsound : 'Wins material: ';
      if (lm.length === 0 && taken.length > 1) {
        const what = listPieces(taken.map(t => Object.keys(PIECE).find(k => PIECE[k] === t) || 'p'));
        sentences.push(`${lead}${side(loser)}'s ${what} are taken.`);
      } else {
        sentences.push(`${lead}${side(loser)}'s ${first.piece} is lost.`);
      }
    } else {
      sentences.push(`${unsound || 'Promotes: '}the pawn becomes a ${first.piece}.`);
    }
    const second = events[1];
    if (second && second.kind !== first.kind) {
      sentences.push(second.kind === 'capture'
        ? `Then ${side(loser)}'s ${second.piece} goes too.`
        : 'Then the pawn promotes.');
    }
    const left = lm.length === 0
      ? `king and ${listPieces(wm)} against the bare king`
      : `${listPieces(wm)} against ${listPieces(lm)}`;
    sentences.push(`That leaves ${left}.`);
  } else if (mated) {
    const m = material(fen);
    const wm = winner === 'w' ? m.w : m.b;
    sentences.push(`${unsound || 'Mates: '}${side(winner)} mates with ${listPieces(wm) || 'the king'}.`);
  } else {
    sentences.push(`${unsound}${side(winner)} wins with best play, says the tablebase.`);
  }
  return sentences.join(' ');
}
