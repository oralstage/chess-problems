/**
 * Stockfish reports its score from the side to move. Engine displays show it
 * from White's side (lichess, chess.com): + when White is better, - when Black
 * is, whoever is to move. Flip when Black is to move.
 */
export function engineScoreForWhite(fen: string, evalScore: number, mateIn: number | null): string {
  const blackToMove = (fen.split(' ')[1] || 'w') === 'b';
  if (mateIn !== null) return `M${blackToMove ? -mateIn : mateIn}`;
  const e = blackToMove ? -evalScore : evalScore;
  return `${e > 0 ? '+' : ''}${e.toFixed(1)}`;
}
