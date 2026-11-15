/**
 * Studies whose recorded solution the endgame tablebase overturns although
 * the task itself still has an answer: the source's move throws the result
 * away and another move keeps it. They stay in play, judged by the tablebase
 * instead of the record -- every move of the solver's is asked about, the
 * recorded move included, and giving up shows the tablebase's line.
 *
 * Unlike checked-unsound.ts (no answer at all: kept out of rated play and
 * opened as unsound). Only tablebase proofs go in, one problem at a time, as
 * reports come. `record` is the source's line as its text has it, shown with
 * `note` after the solve.
 */
export interface TablebaseJudged { record: string; note: string }

export const TABLEBASE_JUDGED: Record<number, TablebaseJudged> = {
  // Report 46 (2026-11-12). lichess tablebase, 2026-11-15: after 1...Na7 the
  // recorded 2.Bb4 is a draw (2...Nb5, 2...Nc6 or 2...Kd8 hold; so does
  // 2...Nc8 3.Bc5 Kd8), and 2.Ba5 is the only move that wins.
  284658: { record: '1...Na7 2.Bb4 Nc8 3.Bc5', note: '2.Bb4 only draws, and 2.Ba5 is the one move that wins' },
};
