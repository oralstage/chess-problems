/**
 * Problems found unsound one by one -- from a player's bug report, checked
 * by a program -- that YACPDB does not (yet) tag Unsound or No solution, so
 * no keyword keeps them out. `by` names what checked it and `note` what it
 * found; both are shown on the problem's page ("checked with <by>, <note>").
 *
 * Proofs go in: Popeye for a mate, the endgame tablebase (seven men or
 * fewer) for a study. An engine's evaluation is not one, and an entry that
 * rests on it says so: `by: 'Stockfish'` is worded on the page as what the
 * engine finds, not as a fact about the problem (D566829, report 28, decided
 * 2026-11-15 -- out of rated play either way, where being wrong costs one
 * sound problem its place).
 *
 * Kept out of rated play and the daily (unfit-problems.ts), and opened like a
 * problem with no solution (src/utils/noSolution.ts). Hand-kept.
 */
export interface CheckedUnsound { by: 'Popeye' | 'the endgame tablebase' | 'Stockfish'; note: string }

export const CHECKED_UNSOUND: Record<number, CheckedUnsound> = {
  // Report 40 (2026-11-06). YACPDB tags it Cooked, but its recorded line is
  // the intention marked as a try. Popeye 4.65, 2026-11-08: four tries, no key.
  632018: { by: 'Popeye', note: 'the intended key 1.Bh7 is refuted by 1...Ba3+, and no other first move mates in two' },
  // Report 42 (2026-11-06). Popeye 4.65, 2026-11-08: five tries, no key.
  577984: { by: 'Popeye', note: 'the recorded key 1.Sb5 is refuted by 1...Sf5, and no other first move mates in three' },
  // Report 38 (2026-11-01). Tagged Attention, with YACPDB's comment "Unclear
  // what the author intended (#3? - with some cooks)". Popeye 4.65,
  // 2026-11-08: every first move is refuted.
  661706: { by: 'Popeye', note: 'no first move mates in two — YACPDB itself notes that what the composer intended is unclear' },
  // Report 26 (2026-10-26). lichess tablebase, 2026-11-08: the position after
  // the recorded 1.e8=Q+ Qxe8 (seven men) is a draw.
  279814: { by: 'the endgame tablebase', note: 'the position after the recorded 1.e8=Q+ Qxe8 is a draw, so White does not win' },
  // Report 29 (2026-10-26). lichess tablebase, 2026-11-08: the diagram
  // (seven men) is a draw.
  275119: { by: 'the endgame tablebase', note: 'the diagram itself is a draw, so White cannot win' },
  // Report 28 (2026-10-26). Filed "+", 14 men. Stockfish (native, depth
  // 25-30, 2026-11-15): 1.Kb1 is the only move that does not lose, and after
  // 1...Rg4 only 2.Nd4 holds (about -0.3); 1...Rxb3+ 2.Ka1 does win. The
  // reporter read the same line. Not a proof.
  566829: { by: 'Stockfish', note: 'it is filed as a win, but the engine finds none — after 1.Kb1 Rg4 White only just holds the draw with 2.Nd4' },
};

export const CHECKED_UNSOUND_IDS: number[] = Object.keys(CHECKED_UNSOUND).map(Number);
