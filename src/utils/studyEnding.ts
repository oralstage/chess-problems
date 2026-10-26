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

/** A theoretical ending the study ends in, named with its one rule and a
 *  link to the Wikipedia section that explains it. Only the ones a solver
 *  cannot see by looking: a queen or rook against a bare king needs no
 *  name, the wrong bishop or the Philidor position does. Read from the
 *  material left once the tablebase line's last capture or promotion has
 *  happened (or the position itself if there is none), and only where the
 *  tablebase's result agrees with what the rule says. */
export interface EndingTheory { text: string; label: string; url: string }

const WP = 'https://en.wikipedia.org/wiki/';

export function studyEndingTheory(fen: string, v: TablebaseVerdict): EndingTheory | null {
  // Read first the position the solution ends in (Lucena is Lucena before
  // the pawn queens), then the one left after the line's last capture or
  // promotion (bishop and knight against a king whose last piece was taken).
  const chess = new Chess(fen);
  let after: string | null = null;
  for (const san of v.line) {
    let mv;
    try { mv = chess.move(san); } catch { break; }
    if (!mv) break;
    if (mv.captured || mv.promotion) after = chess.fen();
  }
  return classifyEnding(fen, v) ?? (after ? classifyEnding(after, v) : null);
}

function classifyEnding(at: string, v: TablebaseVerdict): EndingTheory | null {
  const board = new Chess(at).board();
  type Man = { type: string; color: 'w' | 'b'; file: number; rank: number; dark: boolean };
  const men: Man[] = [];
  board.forEach((row, r) => row.forEach((sq, f) => {
    // a1 is dark: file index 0, rank 1, an odd sum.
    if (sq && sq.type !== 'k') men.push({ type: sq.type, color: sq.color, file: f, rank: 8 - r, dark: (f + (8 - r)) % 2 === 1 });
  }));
  const of = (c: 'w' | 'b') => men.filter(m => m.color === c);
  const kinds = (c: 'w' | 'b') => of(c).map(m => m.type).sort().join('');
  const sides: ('w' | 'b')[] = ['w', 'b'];
  const draw = v.winner === null;

  for (const a of sides) {
    const d = a === 'w' ? 'b' : 'w';
    const A = of(a), D = of(d), ka = kinds(a), kd = kinds(d);
    const wins = v.winner === a;

    // Bishop and rook pawn(s) on one rook file, against the bare king, the
    // bishop not covering the promotion corner: a draw.
    const pawns = A.filter(m => m.type === 'p');
    const bishops = A.filter(m => m.type === 'b');
    if (draw && D.length === 0 && bishops.length === 1 && pawns.length > 0 && A.length === pawns.length + 1
      && pawns.every(p => p.file === pawns[0].file) && (pawns[0].file === 0 || pawns[0].file === 7)) {
      const promoRank = a === 'w' ? 8 : 1;
      const cornerDark = (pawns[0].file + promoRank) % 2 === 1;
      if (bishops[0].dark !== cornerDark) {
        return { text: 'The wrong bishop: it cannot cover the corner the pawn queens on, so the defending king sits there and the extra material does not win.', label: 'Wikipedia: Wrong bishop', url: `${WP}Wrong_bishop#Bishop_and_rook_pawn` };
      }
    }
    if (draw && ka === 'nn' && kd === '') {
      return { text: 'Two knights cannot force mate against a bare king.', label: 'Wikipedia: Two knights endgame', url: `${WP}Two_knights_endgame#Two_knights` };
    }
    if (wins && ka === 'bn' && kd === '') {
      return { text: 'Bishop and knight mate: the king has to be driven into a corner of the bishop’s colour.', label: 'Wikipedia: Bishop and knight checkmate', url: `${WP}Bishop_and_knight_checkmate#Method` };
    }
    if (ka === 'pr' && kd === 'r') {
      return wins
        ? { text: 'Rook and pawn against rook: the winning method is the Lucena position — building a bridge.', label: 'Wikipedia: Lucena position', url: `${WP}Lucena_position#The_winning_method:_building_a_bridge` }
        : draw ? { text: 'Rook and pawn against rook: the defending method is the Philidor position.', label: 'Wikipedia: Philidor position', url: `${WP}Rook_and_pawn_versus_rook_endgame#Philidor_position` } : null;
    }
    if (ka === 'q' && kd === 'p') {
      const p = D[0];
      const seventh = d === 'w' ? p.rank === 7 : p.rank === 2;
      if (seventh) {
        if (draw && (p.file === 0 || p.file === 7)) return { text: `Queen against a rook pawn on the seventh: the defending king hides in the corner and stalemate saves it.`, label: 'Wikipedia: Queen versus pawn endgame', url: `${WP}Queen_versus_pawn_endgame#Rook_pawn` };
        if (draw && (p.file === 2 || p.file === 5)) return { text: `Queen against a bishop pawn on the seventh: the defending king steps into the corner, and taking the pawn would then be stalemate, so the queen cannot win.`, label: 'Wikipedia: Queen versus pawn endgame', url: `${WP}Queen_versus_pawn_endgame#Bishop_pawn` };
        if (wins) return { text: 'Queen against a centre or knight pawn on the seventh: the queen wins by forcing the king in front of the pawn.', label: 'Wikipedia: Queen versus pawn endgame', url: `${WP}Queen_versus_pawn_endgame#Central_pawn_or_knight_pawn` };
      }
    }
    if (wins && ka === 'q' && kd === 'r') {
      return { text: 'Queen against rook: a win, but a long one.', label: 'Wikipedia: Queen versus rook', url: `${WP}Pawnless_chess_endgame#Queen_versus_rook` };
    }
    if (draw && ka === 'r' && (kd === 'b' || kd === 'n')) {
      return { text: `Rook against ${kd === 'b' ? 'bishop' : 'knight'}: usually a draw, even a piece up.`, label: 'Wikipedia: Pawnless endings', url: `${WP}Pawnless_chess_endgame#Common_pawnless_endings_(rook_and_minor_pieces)` };
    }
  }
  // Bishops of opposite colours, pawns or not: a strong drawing tendency.
  const wb = of('w').filter(m => m.type === 'b'), bb = of('b').filter(m => m.type === 'b');
  if (draw && wb.length === 1 && bb.length === 1 && wb[0].dark !== bb[0].dark
    && men.every(m => m.type === 'b' || m.type === 'p') && men.some(m => m.type === 'p')) {
    return { text: 'Bishops of opposite colours: the defender blockades the pawns on squares the other bishop cannot attack, and even extra pawns often do not win.', label: 'Wikipedia: Opposite-coloured bishops', url: `${WP}Opposite-colored_bishops_endgame#Drawing_tendency` };
  }
  return null;
}
