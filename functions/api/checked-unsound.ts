/**
 * Problems found unsound one by one -- from a player's bug report, checked
 * with Popeye -- that YACPDB does not (yet) tag Unsound or No solution, so no
 * keyword keeps them out. Each one has no solution of the stated length at
 * all; the note says what Popeye found, and is shown on the problem's page.
 *
 * Kept out of rated play and the daily (unfit-problems.ts), and opened like a
 * problem with no solution (src/utils/noSolution.ts). Hand-kept: add a line
 * only after Popeye has been run on the diagram.
 */
export const CHECKED_UNSOUND: Record<number, string> = {
  // Report 40 (2026-11-06). YACPDB tags it Cooked, but its recorded line is
  // the intention marked as a try. Popeye 4.65, 2026-11-08: four tries, no key.
  632018: 'the intended key 1.Bh7 is refuted by 1...Ba3+, and no other first move mates in two',
  // Report 42 (2026-11-06). Popeye 4.65, 2026-11-08: five tries, no key.
  577984: 'the recorded key 1.Sb5 is refuted by 1...Sf5, and no other first move mates in three',
  // Report 38 (2026-11-01). Tagged Attention, with YACPDB's comment "Unclear
  // what the author intended (#3? - with some cooks)". Popeye 4.65,
  // 2026-11-08: every first move is refuted.
  661706: 'no first move mates in two — YACPDB itself notes that what the composer intended is unclear',
};

export const CHECKED_UNSOUND_IDS: number[] = Object.keys(CHECKED_UNSOUND).map(Number);
