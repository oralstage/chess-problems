/**
 * A sentence on how a study's won ending is won, read off the tablebase's
 * line: what changes hands (a piece is lost, a pawn promotes), what is left
 * (king and rook against the bare king), how far the mate is. Like the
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

/** What a known ending is worth, by the winner's and loser's men. */
function endingLabel(winner: string, loser: string): string | null {
  const w = winner.split('').sort().join(''), l = loser.split('').sort().join('');
  if (l === '') {
    if (w === 'q' || w === 'r' || w === 'bb' || w.includes('q') && w.length === 1) return 'a textbook win';
    if (w === 'bn') return 'a long but known win';
    if (/^p+$/.test(w)) return 'the pawn going through';
    if (w.includes('q') || w.includes('r')) return 'a textbook win';
    return null;
  }
  if (w === 'q' && l === 'r') return 'a known win';
  if (w === 'q' && (l === 'b' || l === 'n')) return 'a textbook win';
  return null;
}

function material(fen: string): { w: string[]; b: string[] } {
  const w: string[] = [], b: string[] = [];
  for (const ch of fen.split(' ')[0]) {
    if (!/[a-z]/i.test(ch) || ch.toLowerCase() === 'k') continue;
    (ch === ch.toUpperCase() ? w : b).push(ch.toLowerCase());
  }
  return { w, b };
}

/** "3...Nc1 4.Kxc1" for plies [from, to] of the line. */
function excerpt(fen: string, line: string[], from: number, to: number): string {
  const chess = new Chess(fen);
  const out: string[] = [];
  for (let i = 0; i <= to; i++) {
    const turn = chess.turn();
    const num = chess.fen().split(' ')[5];
    const mv = chess.move(line[i]);
    if (!mv) break;
    if (i < from) continue;
    const prefix = turn === 'w' ? `${num}.` : i === from ? `${num}...` : '';
    out.push(prefix + mv.san);
  }
  return out.join(' ');
}

export function studyEndingNote(fen: string, v: TablebaseVerdict): string {
  if (!v.winner) return 'The tablebase holds this as a draw with best play.';
  const winner = v.winner, loser = winner === 'w' ? 'b' : 'w';
  const chess = new Chess(fen);
  type Event = { ply: number; kind: 'capture' | 'promotion'; piece: string; san: string };
  const events: Event[] = [];
  let mated = false;
  for (let i = 0; i < v.line.length; i++) {
    let mv;
    try { mv = chess.move(v.line[i]); } catch { break; }
    if (!mv) break;
    if (mv.color === winner && mv.captured && mv.captured !== 'p') events.push({ ply: i, kind: 'capture', piece: PIECE[mv.captured], san: mv.san });
    else if (mv.color === winner && mv.promotion) events.push({ ply: i, kind: 'promotion', piece: PIECE[mv.promotion], san: mv.san });
  }
  mated = chess.isCheckmate();
  const toMove = fen.split(' ')[1] === 'b' ? 'b' : 'w';
  const lineMoves = v.line.filter((_, i) => (i % 2 === 0 ? toMove : toMove === 'w' ? 'b' : 'w') === winner).length;
  const mate = v.mateIn != null
    ? (lineMoves < v.mateIn
      ? `Mate in ${v.mateIn} against the best defence; the line below gets there in ${lineMoves}.`
      : `Mate in ${v.mateIn}.`)
    : `Mate in ${lineMoves} along this line.`;

  const sentences: string[] = [];
  const first = events[0];
  if (first) {
    if (first.kind === 'capture') {
      const text = first.ply <= 5
        ? `${side(loser)}'s ${first.piece} is lost — ${excerpt(fen, v.line, 0, first.ply)}.`
        : `${side(loser)}'s ${first.piece} falls on move ${Math.floor((first.ply + (toMove === 'b' ? 1 : 0)) / 2) + Number(fen.split(' ')[5])} (${first.san}).`;
      sentences.push(text);
    } else {
      sentences.push(first.ply <= 5
        ? `The pawn promotes — ${excerpt(fen, v.line, 0, first.ply)}.`
        : `The pawn promotes on ${first.san}.`);
    }
    const second = events[1];
    if (second && second.kind !== first.kind) {
      sentences.push(second.kind === 'capture'
        ? `Then ${side(loser)}'s ${second.piece} goes too (${second.san}).`
        : `Then the pawn promotes (${second.san}).`);
    }
    // What is left once the line's last event has happened.
    const after = new Chess(fen);
    for (let i = 0; i <= events[events.length - 1].ply; i++) after.move(v.line[i]);
    const m = material(after.fen());
    const wm = winner === 'w' ? m.w : m.b, lm = winner === 'w' ? m.b : m.w;
    const left = lm.length === 0
      ? `king and ${listPieces(wm)} against the bare king`
      : `${listPieces(wm)} against ${listPieces(lm)}`;
    const label = endingLabel(wm.join(''), lm.join(''));
    sentences.push(`That leaves ${left}${label ? `, ${label}` : ''}.`);
  } else if (mated) {
    const m = material(fen);
    const wm = winner === 'w' ? m.w : m.b;
    sentences.push(`Nothing is captured: ${side(winner)} mates with ${listPieces(wm) || 'the king'}.`);
  }
  sentences.push(mate);
  return sentences.join(' ');
}
