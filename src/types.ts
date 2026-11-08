export type Genre = 'direct' | 'help' | 'self' | 'study' | 'retro';

export type Category = 'twomover' | 'threemover' | 'moremover'
  | 'help2' | 'help3' | 'helpmore' | 'self' | 'study' | 'retro';

export interface CategoryDef {
  category: Category;
  title: string;
  brief: string;
  genre: Genre;
  group?: string;       // group label for accordion (e.g. 'Direct Mates', 'Helpmates')
  minMoves?: number;    // undefined = no filter
  maxMoves?: number;    // undefined = no filter, 0 = no upper limit
}

export const CATEGORY_DEFS: CategoryDef[] = [
  // Direct Mates (accordion group)
  { category: 'twomover', title: 'Twomovers', brief: 'White mates in 2 moves', genre: 'direct', group: 'Direct Mates', minMoves: 2, maxMoves: 2 },
  { category: 'threemover', title: 'Threemovers', brief: 'White mates in 3 moves', genre: 'direct', group: 'Direct Mates', minMoves: 3, maxMoves: 3 },
  { category: 'moremover', title: 'Moremovers', brief: 'White mates in 4+ moves', genre: 'direct', group: 'Direct Mates', minMoves: 4, maxMoves: 0 },
  // Helpmates (accordion group)
  { category: 'help2', title: 'Helpmate in 2', brief: 'Cooperate to mate in 2', genre: 'help', group: 'Helpmates', minMoves: 2, maxMoves: 2 },
  { category: 'help3', title: 'Helpmate in 3', brief: 'Cooperate to mate in 3', genre: 'help', group: 'Helpmates', minMoves: 3, maxMoves: 3 },
  { category: 'helpmore', title: 'Helpmate in 4+', brief: 'Cooperate to mate in 4+ moves', genre: 'help', group: 'Helpmates', minMoves: 4, maxMoves: 0 },
  // Standalone categories
  { category: 'self', title: 'Selfmates', brief: 'White forces Black to deliver mate', genre: 'self' },
  { category: 'study', title: 'Studies', brief: 'Endgame compositions — win or draw', genre: 'study' },
  { category: 'retro', title: 'Retros', brief: 'Deduce the history of the position', genre: 'retro' },
];

export interface SolutionNode {
  move: string;
  moveUci: string;
  moveSan: string;
  isKey: boolean;
  isTry: boolean;
  isThreat: boolean;
  isMate: boolean;
  isCheck: boolean;
  annotation: string;
  children: SolutionNode[];
  color: 'w' | 'b';
  /** Move number of the segment this node started (1 for genuine first moves,
   *  undefined/null when the source text carried no numbering). Used to keep
   *  broken-mainline fragments (e.g. a leaked "10. Ke5") out of the accepted
   *  solving roots. */
  moveNum?: number | null;
  /** This move sits on a line YACPDB records as a cook — "{(Cook)}" written
   *  inside the line, or a "Cook:" / "Cooks 1.…" label at its head. The line
   *  is still parsed and shown; it is simply not one of the solutions the
   *  problem asks for. */
  isCook?: boolean;
  /** This move sits under a "refutation:" heading: a line the editor gives as
   *  breaking the intended solution. Shown, but never chosen as the board's
   *  reply while a recorded reply that is not one remains. */
  isRefutation?: boolean;
}

export interface ChessProblem {
  id: number;
  fen: string;
  authors: string[];
  sourceName: string;
  sourceYear: number | null;
  stipulation: string;
  moveCount: number;
  genre: Genre;
  difficulty: string;
  difficultyScore: number;
  pieceCount: number;
  solutionTree: SolutionNode[];       // key moves only (for solving)
  fullSolutionTree: SolutionNode[];   // all moves including tries (for "All variations")
  solutionText: string;
  keywords: string[];
  award: string;
  _twinApplied?: boolean;
  _originalFen?: string;
  /** Set once the solution has been parsed: true when the source records
   *  nothing the solver can play (see utils/noSolution). Undefined means the
   *  question has not been asked yet, which is not the same as "no". */
  _noSolution?: boolean;
  /** First moves of the cook lines added from Popeye (src/utils/cookLines.ts), as SAN. */
  _popeyeCooks?: string[];
  twins?: import('./services/solutionParser').TwinData[];
}

export type ProblemStatus = 'solved' | 'skipped' | 'in-progress' | 'failed';

/** The board's square colours. Kept in localStorage (cp-board-theme), so
    it is a setting, not a mode. 'classic' is the printed diagram: white
    squares, the dark ones hatched, as a thermal printer would put it out. */
export type BoardTheme = 'green' | 'wood' | 'paper' | 'classic';

/** The piece set, chosen apart from the squares (cp-piece-set). */
export type PieceSet = 'mpchess' | 'cburnett' | 'companion' | 'merida' | 'alpha';

export interface ProblemProgress {
  [problemId: string]: ProblemStatus;
}

export interface GenreStats {
  solved: number;
  streak: number;
  bestStreak: number;
}

export type AppView = 'mode-select' | 'solving' | 'history' | 'themes' | 'terms';

export interface ThemeInfo {
  key: string;
  name: string;
  nameJa: string;
  description: string;
}
