import { Chess } from 'chess.js';
import type { ChessProblem } from '../types';
import { keyPlays, mainLinePlays } from './duplex';
import { UNPLAYABLE_KEY_IDS } from '../../functions/api/unplayable-keys';
import { UNPLAYABLE_HELP_IDS } from '../../functions/api/unplayable-help';
import { UNPLAYABLE_IDS } from '../../functions/api/unplayable-filter';
import { CHECKED_UNSOUND, type CheckedUnsound } from '../../functions/api/checked-unsound';
import { NO_SOLUTION_IDS, LONGER_SOLUTION } from '../../functions/api/popeye-checked';

/**
 * True when the source records no move the solver could ever play, so the
 * board is a trap: every move they try comes back wrong, the hint has nothing
 * to point at, and Give Up has no line to replay. YACPDB keeps such problems
 * on purpose -- a work that was broken after publication is still a work, and
 * its tries are still worth reading -- and marks most of them Unsound.
 *
 * The test is the shape of the tree, never the keyword. Plenty of unsound
 * problems still carry the key the composer intended and are solved exactly
 * as they were composed; what decides it is whether anything at all is
 * written down for the side the solver is about to move. D251073 (Savournin,
 * 2nd Prize 1997, later broken) has a set play and six refuted tries and no
 * key: the three roots are all Black's, and the solver holds White.
 *
 * It says nothing until the solution has been parsed, and nothing at all
 * about:
 *  - retro, where the solver holds both colours and working out whose turn it
 *    is IS the problem;
 *  - helpmates, where the solver plays both sides, so a root of either colour
 *    is one they can play;
 *  - black-to-move studies, whose roots are all Black's because the board
 *    plays the recorded first move itself before handing over.
 *
 * A key that is written down but cannot be played on the board (notation the
 * parser cannot resolve, a position the import got wrong) is not caught here.
 * That needs the board, and a false positive would take the solve away from a
 * sound problem -- much the worse of the two mistakes.
 */
export function hasNoRecordedSolution(p: ChessProblem): boolean {
  // Not read yet: an empty tree here means nothing has been parsed.
  if (!p.solutionText) return false;
  if (p.genre === 'retro') return false;
  if (p.solutionTree.length === 0) return true;
  if (p.genre === 'help') return false;
  if (p.genre === 'study' && p.fen.split(' ')[1] === 'b') return false;
  // Everything left is White to play.
  return p.solutionTree.every(n => n.color !== 'w');
}

/* The problems rated play leaves out because their recorded solution cannot
   be played on the diagram: generated over the whole database by
   scripts/find-unplayable-keys.ts, find-unplayable-helpmates.ts and the
   mate-in-one pass of 2026-08-30. */
const UNPLAYABLE = new Set<number>([...UNPLAYABLE_KEY_IDS, ...UNPLAYABLE_HELP_IDS, ...UNPLAYABLE_IDS]);

/**
 * True when the source does record a solution, but not one this board can
 * play: D400774 (#3, bug report 36) records "1. Qxe6" and the cooks "1.Qh7"
 * and "1.Qb7" with the white queen on e6 itself, so no move the solver tries
 * can ever be right. Rated play has always skipped these; a problem opened
 * from the list or a search used to come up as an ordinary board.
 *
 * Two conditions, both needed. The problem is on one of the lists -- the
 * board test hasNoRecordedSolution stays clear of (see there) was run on the
 * whole database once, and its answers are what the rated pool trusts. And
 * the test still holds on the tree parsed now: the lists date from older
 * parsers, and a problem a later fix made playable must not lose its solve.
 * A helpmate has to play a whole solution through; elsewhere the key alone
 * decides, since a direct mate's main line runs key-then-threat.
 */
export function hasUnplayableSolution(p: ChessProblem): boolean {
  if (!UNPLAYABLE.has(p.id)) return false;
  if (p.solutionTree.length === 0) return false; // hasNoRecordedSolution's case
  // Outside helpmates only a root of the side to move is a key: a set-play
  // line of the other side playing on the board is no solve (D348167, whose
  // "1…Da1" set play became Black's once the parser read the ellipsis).
  const mover = p.fen.split(' ')[1];
  return p.genre === 'help'
    ? !p.solutionTree.some(r => mainLinePlays(p.fen, r))
    : !p.solutionTree.some(r => r.color === mover && keyPlays(p.fen, r));
}

/**
 * The source's note that the key it records does not work: "1.Ta4xd4 ! - aber
 * unlösbar" ("but unsolvable"). 61 direct mates carry it, none with an Unsound
 * or No solution keyword, and all record the key and nothing more -- so the
 * board took the intended key as the solution and then, played on with the
 * engine, showed that it fails (bug report, 2026-10-15, D54224). This is the
 * one note read from the text: it is uniform, and it says the key itself
 * fails, not that the problem is cooked. Free-text "no solution" is not --
 * it is used for one twin of several, inside cook notes, and for claims of a
 * different length.
 *
 * The rated draw and the daily keep these out through a generated id list
 * (functions/api/unsolvable-noted.ts), since the problems table holds no
 * solution text to match in SQL.
 */
/**
 * What Popeye or the endgame tablebase found on a problem a bug report showed
 * unsound, where YACPDB has no Unsound tag to say so
 * (functions/api/checked-unsound.ts). D632018
 * (#2, report 40) was accepted as solved when the board's random defence
 * missed the one refutation of the intended key.
 */
export function checkedUnsoundNote(p: Pick<ChessProblem, 'id'>): CheckedUnsound | null {
  return CHECKED_UNSOUND[p.id] ?? null;
}

/* The direct mates a Popeye check found with no solution as the site serves
   them (functions/api/popeye-checked.ts): YACPDB's key fails and no other
   first move mates in the stated number. Opened like a problem with no
   solution. Not called unsound: whether the work is broken or YACPDB's
   diagram was entered wrongly, the data cannot say. */
const POPEYE_NO_SOLUTION = new Set<number>(NO_SOLUTION_IDS);

export function popeyeFindsNoSolution(p: Pick<ChessProblem, 'id'>): boolean {
  return POPEYE_NO_SOLUTION.has(p.id);
}

/** The last move number of YACPDB's solution, for a direct mate where Popeye
 *  finds no mate in the stated number and the recorded solution runs longer
 *  (a #2 whose lines go to move 3). Solvable as recorded; said after the
 *  solve. Null for every other problem. */
export function longerSolutionMoves(p: Pick<ChessProblem, 'id'>): number | null {
  return LONGER_SOLUTION[p.id] ?? null;
}

export const UNSOLVABLE_NOTE = /aber\s+unl(?:ö|oe)sbar/i;

export function hasUnsolvableNote(p: Pick<ChessProblem, 'solutionText'>): boolean {
  return UNSOLVABLE_NOTE.test(p.solutionText || '');
}

/**
 * The side whose turn it is not, already in check: no game reaches such a
 * diagram. D576211 (#2) has the black king on d6 in check from the bishop on
 * b4 with White to move, and chess.js then calls whatever White plays mate --
 * so every move would have been accepted. Opened as a problem with no
 * solution. Returns the side in check.
 *
 * The mover is Black in a helpmate (Black plays first whatever the FEN
 * says) and as the FEN has it otherwise, after the black-to-move study flip
 * that runs before this is asked -- unless the text opens with the other
 * side ("1...") and records no line for the expected mover at all. Those are
 * "Black to play, White mates" tasks entered as #2 (D176017 "1...Qb7
 * 2.Bxb7#") and helpmates that open with White (D306650), legal with the
 * other side to move. A set play written before a White key ("1...Ka1
 * 2.Qa3# / 1.Ka4!") does not move the turn. Where the turn is in doubt the
 * diagram counts as illegal only if it is under both readings: D80589 has
 * White in check and records only Black's moves -- illegal with Black to
 * move, legal with White to move and the key simply missing. Retro is left
 * alone: whose turn it is is the problem there (D150723 turns on this).
 *
 * The rated draw and the daily keep these out through a generated id list
 * (functions/api/illegal-diagrams.ts, scripts/find-illegal-diagrams.ts).
 */
export function sideWronglyInCheck(
  p: Pick<ChessProblem, 'fen' | 'genre' | 'solutionTree' | 'solutionText'>,
): 'White' | 'Black' | null {
  if (p.genre === 'retro' || !p.fen) return null;
  const parts = p.fen.split(' ');
  const expected: 'w' | 'b' = p.genre === 'help' || parts[1] === 'b' ? 'b' : 'w';
  const flipped: 'w' | 'b' = expected === 'w' ? 'b' : 'w';
  const opensWithOther = /^\s*(?:\{[^}]*\}\s*)*1\s*\.\s*\.\./.test(p.solutionText || '');
  const turnInDoubt = opensWithOther && !p.solutionTree.some(n => n.color === expected);
  const inCheck = (side: 'w' | 'b'): boolean => {
    const q = [...parts];
    q[1] = side;
    if (q.length > 3) q[3] = '-';
    try { return new Chess(q.join(' ')).isCheck(); } catch { return false; }
  };
  // Illegal only if it is illegal whichever side is read as moving: where the
  // text leaves the turn in doubt, a reading that is legal wins.
  const movers = turnInDoubt ? [flipped, expected] : [expected];
  if (!movers.every(m => inCheck(m === 'w' ? 'b' : 'w'))) return null;
  const side = movers[0] === 'w' ? 'b' : 'w';
  return side === 'w' ? 'White' : 'Black';
}

/**
 * YACPDB's own marks that the entry is not a sound diagram to solve -- its
 * bookkeeping, not themes, so they are kept out of the theme list too.
 *  - "To delete": the entry is being removed (a wrong diagram, a duplicate, a
 *    twin or phase entered on its own). D267111 (#3) is a wrong diagram with
 *    "1.Ka2-a1" for a solution; Popeye finds no mate in it.
 *  - "Position?": the diagram is in doubt. Of the 155 in the site's genres,
 *    102 are not even legal positions (a king missing, or the side to move can
 *    take the enemy king) and 19 more have no solution by Popeye (2026-09-30).
 *  - "Wrong position (see References)": the diagram is known to be wrong.
 * The pointer to the right entry lives in YACPDB's comments, which the import
 * does not keep. Nobody sets out to solve a problem the source itself doubts,
 * so these get the same page as one with no solution at all.
 */
export type YacpdbFlag = 'delete' | 'doubtful' | 'wrong' | 'unsound';

/* "Unsound" is a verdict on the problem, not on the diagram: the stipulation
   does not hold. Popeye on a random sample (2026-10-26): of 30 direct #2s
   marked Unsound and not Cooked, none has a mate in two; of 15 #3s, 13 have
   no mate in three; where a mate does exist it is not the composer's key.
   E414230 (=, Loyd) is lost for White whatever is played. Solving one was a
   string of wrong answers, or a "correct" composer's key that does not work.
   It stays a theme tag (it is a term a solver may want explained), unlike
   the bookkeeping marks below. */
const FLAG_KEYWORDS: Record<string, YacpdbFlag> = {
  'To delete': 'delete',
  'Position?': 'doubtful',
  'Wrong position (see References)': 'wrong',
  'Unsound': 'unsound',
};

/** YACPDB's bookkeeping marks, kept out of the theme list. */
export function isFlagKeyword(keyword: string): boolean {
  return keyword in FLAG_KEYWORDS && keyword !== 'Unsound';
}

export function yacpdbFlag(p: ChessProblem): YacpdbFlag | null {
  for (const k of p.keywords ?? []) {
    const flag = FLAG_KEYWORDS[k];
    if (flag) return flag;
  }
  return null;
}

export const FLAG_TEXT: Record<YacpdbFlag, { label: string; sub: string; notice: string }> = {
  delete: {
    label: 'Marked for deletion',
    sub: 'YACPDB marks this entry for deletion — see below.',
    notice: 'YACPDB marks this entry for deletion (a wrong diagram, or a duplicate of another entry), so it is not offered for solving here. What the source does have is below.',
  },
  doubtful: {
    label: 'Doubtful diagram',
    sub: 'YACPDB marks this diagram as doubtful — see below.',
    notice: 'YACPDB marks this diagram as doubtful — it may not be the position the composer published — so it is not offered for solving here. What the source does have is below.',
  },
  wrong: {
    label: 'Wrong diagram',
    sub: 'YACPDB marks this diagram as wrong — see below.',
    notice: 'YACPDB marks this diagram as wrong, so it is not offered for solving here. What the source does have is below.',
  },
  unsound: {
    label: 'Unsound',
    sub: 'YACPDB marks this problem as unsound — see below.',
    notice: 'YACPDB marks this problem as unsound: the stipulation does not hold, so it is not offered for solving here. What the source does have is below.',
  },
};
