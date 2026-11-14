import type { SolveStatus } from '../hooks/useProblem';
import { isPixel } from './DotIcon';
import { type RatedDifficulty, type RatedMoves, RATED_RELATIVE, RATED_CONTEST, RATED_DIFFICULTY_LABEL, RATED_DIFFICULTY_OFFSET, RATED_MOVES } from '../utils/ratedDifficulty';

interface FeedbackPanelProps {
  status: SolveStatus;
  feedback: string;
  moveHistory: string[];
  /** True while the opponent's reply is on its way. Nothing under the board
   *  may appear or disappear during that window: the whole point of the pause
   *  is that the only thing moving is the piece. */
  waitingForAutoPlay?: boolean;
  hintActive: boolean;
  onReset: () => void;
  onShowSolution: () => void;
  onNextProblem?: () => void;
  onRandomProblem?: () => void;
  onShowHint: () => void;
  onHideHint?: () => void;
  onAnalyze?: () => void;
  /** A solved study the tablebase covers: draw the next move of the line on
   *  the board as an arrow, on or off. */
  onToggleLine?: () => void;
  lineShown?: boolean;
  /** Opens the free-movement analysis board (solving state only). */
  onAnalysisBoard?: () => void;
  /** The "ask before Give Up" setting (in rated play, before the first move too). Undefined hides the checkbox. */
  askBefore?: boolean;
  onChangeAskBefore?: (on: boolean) => void;
  analyzing?: boolean;
  analysisResult?: string | null;
  stockfishLoading?: boolean;
  refutationText?: string | null;
  analysisActive?: boolean;
  lichessAnalysisUrl?: string;
  onPlayEngine?: () => void;
  /** The tablebase's word on the position the solver has set up in free
   *  play, shown where the engine's estimate would be. */
  tablebaseNote?: string;
  onGoHome?: () => void;
  onMoreProblems?: () => void;
  onPrevDaily?: () => void;
  onNextDaily?: () => void;
  moreCategoryLabel?: string;
  solutionLoading?: boolean;
  ratingDelta?: number | null;
  playerRating?: number;
  playerRd?: number;
  problemRating?: number;
  problemRatingDelta?: number | null;
  hideHintUntilWrong?: boolean;
  /** No hint to give: the solution cannot be played on this board. */
  hideHint?: boolean;
  /** A board set as an exercise — a column, a class, a set to be handed in —
      is not one to be given up on. Off by default: most boards are not
      exercises, and the site's own never withholds it. */
  hideGiveUp?: boolean;
  /** Nothing to try again: the source records no solution, and putting the
      solver back on the board would only start the wrong answers over. */
  hideTryAgain?: boolean;
  wrongMoveCount?: number;
  onBackToRated?: () => void;
  reviewNextDays?: number;
  ratedDifficulty?: RatedDifficulty;
  onChangeDifficulty?: (d: RatedDifficulty) => void;
  /** The length the rated pool is narrowed to, a dropdown beside the
   *  difficulty's (#2 / #3 / #4+, the problem list's three groups). */
  ratedMoves?: RatedMoves;
  onChangeMoves?: (m: RatedMoves) => void;
  /** Names the chips: #2 for direct mates, h#2 for helpmates, s#2 for selfmates. */
  ratedGenre?: 'direct' | 'self' | 'help' | 'study';
  /** Multi-solution helpmates: how many solutions exist / are found. */
  solutionsTotal?: number;
  solutionsFound?: number;
  duplex?: { black: number; white: number } | null;
  /** The diagram is Black's move (a Black-to-move study, a retro deduced
   *  as Black's turn): the first entry is "1..." and White's moves carry
   *  the numbers. Helpmates keep their own convention (Black's move is 1.). */
  blackToMoveFirst?: boolean;
  /** Moves the solver played themselves (the automatic black opening of a study is not one). */
  userMoveCount?: number;
  /** Rated multi-solution problem underway: the pool can't be changed
   *  mid-match, or switching would be a free escape from the hard half. */
  difficultyLocked?: boolean;
  /** Replies to the first move not met yet: Try again shows the number,
   *  "Try Again (2)", so the solver knows another variation is there. */
  repliesLeft?: number;
  /** Opens the report sheet. Offered only once the solve is decided:
   *  while solving, nobody can tell a broken problem from a hard one. */
  onReportIssue?: () => void;
}

const COUNT_WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
function countWord(n: number): string {
  return COUNT_WORDS[n] ?? String(n);
}

export function FeedbackPanel({
  status,
  feedback,
  moveHistory,
  waitingForAutoPlay,
  hintActive,
  onReset,
  onShowSolution,
  onNextProblem,
  onRandomProblem,
  onShowHint,
  onHideHint,
  onAnalyze,
  onToggleLine,
  lineShown,
  onAnalysisBoard,
  askBefore,
  onChangeAskBefore,
  analyzing,
  analysisResult,
  stockfishLoading,
  refutationText,
  analysisActive,
  lichessAnalysisUrl,
  onPlayEngine,
  tablebaseNote,
  onGoHome,
  onMoreProblems,
  onPrevDaily,
  onNextDaily,
  moreCategoryLabel,
  solutionLoading,
  ratingDelta,
  playerRating,
  playerRd,
  problemRating,
  problemRatingDelta,
  hideHintUntilWrong,
  hideHint,
  hideGiveUp,
  hideTryAgain,
  wrongMoveCount = 0,
  onBackToRated,
  reviewNextDays,
  ratedDifficulty,
  onChangeDifficulty,
  ratedMoves,
  onChangeMoves,
  ratedGenre,
  solutionsTotal,
  solutionsFound = 0,
  duplex = null,
  blackToMoveFirst = false,
  userMoveCount = moveHistory.length,
  difficultyLocked,
  repliesLeft,
  onReportIssue,
}: FeedbackPanelProps) {
  const tryAgainLabel = repliesLeft ? `Try Again (${repliesLeft})` : 'Try Again';
  const tryAgainTitle = repliesLeft ? `${repliesLeft} more ${repliesLeft === 1 ? 'defence' : 'defences'} to see` : undefined;
  return (
    <div className="fb-panel space-y-3">
      {/* Move history (only during solving — after solving, Solution section shows same info) */}
      {moveHistory.length > 0 && status === 'solving' && !waitingForAutoPlay && (
        <div className="text-sm text-gray-600 dark:text-gray-400">
          <span className="text-xs text-gray-400">Moves: </span>
          {moveHistory.map((m, i) => {
            // Which entries open a numbered pair: even indices normally;
            // with Black to move first, the opening black move reads "1..."
            // and White's moves (odd indices) carry the numbers.
            const numbered = blackToMoveFirst ? i % 2 === 1 : i % 2 === 0;
            const label = blackToMoveFirst
              ? (i === 0 ? '1... ' : numbered ? `${Math.floor((i - 1) / 2) + 2}. ` : '')
              : (numbered ? `${Math.floor(i / 2) + 1}. ` : '');
            return (
              <span key={i}>
                {label && <span className="text-gray-400">{label}</span>}
                <span className={numbered ? 'font-bold text-gray-900 dark:text-gray-100' : 'text-gray-700 dark:text-gray-300'}>
                  {m}{' '}
                </span>
              </span>
            );
          })}
        </div>
      )}

      {/* Multi-solution helpmates: the count is part of the stipulation
          ("h#2, 3 solutions" in print), so it shows before any move. */}
      {solutionsTotal != null && solutionsTotal > 1 && status === 'solving' && (
        <div className="nb-panel flex items-center gap-2 py-1.5 px-3 text-sm">
          <span className="font-bold text-[var(--ink)] shrink-0">
            {duplex ? 'Duplex' : `${solutionsTotal} solutions`}
          </span>
          <span className={duplex ? 'text-[var(--ink)] font-bold' : 'text-[var(--muted)]'}>
            {duplex && (
              <>
                — {solutionsTotal} solutions: {countWord(duplex.black)} with Black to play,{' '}
                {countWord(duplex.white)} with White to play (Black and White mate the white king).{' '}
              </>
            )}
            {duplex ? 'Found' : '— found'} {solutionsFound}/{solutionsTotal}.{' '}
            {feedback || (duplex ? '' : 'All of them make the solve.')}
          </span>
        </div>
      )}

      {/* Next review interval (review mode only, shown after solving) */}
      {reviewNextDays != null && (
        isPixel() ? (
          // The new look: the same label-and-LED shape as the rating row.
          <div className="nb-panel fb-rating flex flex-wrap items-center gap-3 py-1.5 px-3">
            <span className="fb-rating-label">Next review</span>
            <span className="fb-review-days">~{reviewNextDays} day{reviewNextDays !== 1 ? 's' : ''}</span>
          </div>
        ) : (
        <div className="flex items-center gap-2 py-1.5 px-3 rounded-lg bg-[var(--surface-2)] dark:bg-[var(--surface-2)] text-[var(--ink)] dark:text-[var(--muted)] text-sm">
          <span>🔁</span>
          <span>Next review: <strong>~{reviewNextDays} day{reviewNextDays !== 1 ? 's' : ''}</strong></span>
        </div>
        )
      )}

      {/* Rating bar (rated mode) */}
      {playerRating != null && (
        <div className={`nb-panel flex items-center gap-3 py-1.5 px-3 ${isPixel() ? 'fb-rating flex-wrap' : ''}`}>
          {isPixel() ? (() => {
            // The new look: the rating as it stands now, in the home page's LED
            // digits, with the change beside it.
            const text = `${(playerRd ?? 350) > 200 ? '~' : ''}${Math.round(playerRating)}`;
            return (
              <>
                <span className="fb-rating-label">Your rating</span>
                <span className="fb-rating-led">
                  <span className="off">{'8'.repeat(text.length)}</span>
                  <span className="on">{text}</span>
                </span>
                {ratingDelta != null && (
                  <span className={`fb-rating-delta ${ratingDelta < 0 ? 'neg' : ''}`}>
                    {ratingDelta >= 0 ? '+' : '\u2212'}{Math.abs(ratingDelta)}
                  </span>
                )}
              </>
            );
          })() : (
            <>
              <span className="text-base font-semibold text-gray-700 dark:text-gray-200">
                Your rating: {(playerRd ?? 350) > 200 ? '~' : ''}{Math.round(ratingDelta != null ? playerRating - ratingDelta : playerRating)}
              </span>
              {ratingDelta != null && (
                <span className={`text-base font-bold ${ratingDelta >= 0 ? 'text-green-600 dark:text-green-400' : 'text-[var(--bad)] dark:text-[var(--bad)]'}`}>
                  {ratingDelta >= 0 ? '+' : ''}{ratingDelta}
                </span>
              )}
            </>
          )}
          {ratedDifficulty && onChangeDifficulty && (
            // The two settings travel as one group, so on a phone they wrap
            // to the next line together rather than one each side of it.
            <span className="ml-auto flex items-center gap-2">
              {ratedMoves && onChangeMoves && (
                // A dropdown like the difficulty's, not chips: chips invite a
                // tap, and this is a setting that, like the difficulty, is
                // mostly left alone (the user's call).
                <select
                  value={ratedMoves}
                  onChange={(e) => onChangeMoves(e.target.value as RatedMoves)}
                  disabled={difficultyLocked}
                  title={difficultyLocked ? 'Finish this problem (or give up) first' : undefined}
                  className="nb-input text-xs px-2.5 py-1 focus:outline-none disabled:opacity-50"
                  aria-label="Length"
                >
                  {RATED_MOVES.map(m => {
                    const prefix = ratedGenre === 'help' ? 'h#' : ratedGenre === 'self' ? 's#' : '#';
                    const label = m === 'any' ? 'Any' : m === '4' ? `${prefix}4–9` : m === '10' ? `${prefix}10+` : `${prefix}${m}`;
                    return <option key={m} value={m}>{label}</option>;
                  })}
                </select>
              )}
              <select
                value={ratedDifficulty}
                onChange={(e) => onChangeDifficulty(e.target.value as RatedDifficulty)}
                disabled={difficultyLocked}
                title={difficultyLocked ? 'Finish this problem (or give up) first' : undefined}
                className="nb-input text-xs px-2.5 py-1 focus:outline-none disabled:opacity-50"
                aria-label="Difficulty"
              >
                {RATED_RELATIVE.map(d => {
                  const o = RATED_DIFFICULTY_OFFSET[d];
                  return (
                    <option key={d} value={d}>
                      {RATED_DIFFICULTY_LABEL[d]}{o === 0 ? '' : ` (${o > 0 ? '+' : ''}${o})`}
                    </option>
                  );
                })}
                <optgroup label="Contest level">
                  {RATED_CONTEST.map(d => <option key={d} value={d}>{RATED_DIFFICULTY_LABEL[d]}</option>)}
                </optgroup>
              </select>
            </span>
          )}
          {problemRating != null && (status === 'correct' || status === 'viewing') && (
            <span className={`text-xs text-gray-500 dark:text-gray-300 ${ratedDifficulty && onChangeDifficulty ? '' : 'ml-auto'}`}>
              Problem: {Math.round(problemRatingDelta != null ? problemRating - problemRatingDelta : problemRating)}
            </span>
          )}
        </div>
      )}

      {/* Success */}
      {status === 'correct' && (
        <div className="fb-done-row flex items-center justify-between">
          <div className="flex items-center gap-2">
            {onAnalyze && (
              <button
                onClick={onAnalyze}
                className={`nb-btn px-2.5 py-1.5 text-xs ${
                  analysisActive ? 'bg-[var(--ink)] text-[var(--surface)]' : ''
                }`}
              >
                {analyzing ? '...' : analysisActive ? 'Stop' : 'Engine'}
              </button>
            )}
            {onToggleLine && (
              <button
                onClick={onToggleLine}
                className={`nb-btn px-2.5 py-1.5 text-xs ${
                  lineShown ? 'bg-[var(--ink)] text-[var(--surface)]' : ''
                }`}
              >
                {lineShown ? 'Hide line' : 'Show line'}
              </button>
            )}
            {lichessAnalysisUrl && (
              <a href={lichessAnalysisUrl} target="_blank" rel="noopener noreferrer"
                className="nb-btn px-2.5 py-1.5 text-xs">
                Lichess ↗
              </a>
            )}
            {onPlayEngine && (
              <button onClick={onPlayEngine} className="nb-btn nb-btn-key px-4 py-2 text-sm">
                Play vs engine
              </button>
            )}
            {stockfishLoading && (
              <span className="text-xs text-gray-400">Loading Stockfish...</span>
            )}
            {analysisResult && !analyzing && (
              <span className="text-xs text-[var(--ink)] dark:text-[var(--ink)]">{analysisResult}</span>
            )}
            {tablebaseNote && (
              <span className="text-xs font-bold text-[var(--ink)]">{tablebaseNote}</span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={onReset}
              className="nb-btn px-4 py-2 text-sm"
              title={tryAgainTitle}
            >
              {tryAgainLabel}
            </button>
            {onGoHome ? (
              <>
                <button
                  onClick={onGoHome}
                  className="nb-btn px-4 py-2 text-sm"
                >
                  Home
                </button>
                {onMoreProblems && (
                  <button
                    onClick={onMoreProblems}
                    className="nb-btn nb-btn-key px-5 py-2 text-sm"
                  >
                    {moreCategoryLabel || 'More Problems'} →
                  </button>
                )}
              </>
            ) : (
              <>
                {onBackToRated && (
                  <button
                    onClick={onBackToRated}
                    className="nb-btn nb-btn-key px-5 py-2 text-sm"
                  >
                    Back to Rated
                  </button>
                )}
                {onNextProblem && (
                  <button
                    onClick={onNextProblem}
                    className="nb-btn nb-btn-key px-5 py-2 text-sm"
                  >
                    Next
                  </button>
                )}
                {onRandomProblem && (
                  <button
                    onClick={onRandomProblem}
                    className="nb-btn px-3 py-2 text-sm"
                    title="Random problem"
                  >
                    Random
                  </button>
                )}
              </>
            )}
          </div>
          {(onPrevDaily || onNextDaily) && (
            <div className="flex items-center justify-center gap-3 mt-1">
              {onPrevDaily && (
                <button onClick={onPrevDaily} className="nb-btn px-3 py-1.5 text-xs">
                  Previous
                </button>
              )}
              {onNextDaily && (
                <button onClick={onNextDaily} className="nb-btn px-3 py-1.5 text-xs">
                  Next
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Solving state */}
      {status === 'solving' && (
        <div className="fb-solve-row flex items-center gap-2">
          {solutionLoading && (
            <span className="text-xs text-gray-400 dark:text-gray-500 animate-pulse">Loading...</span>
          )}
          {!solutionLoading && !hintActive && !hideHint && !(hideHintUntilWrong && wrongMoveCount === 0) && (
            <button
              onClick={onShowHint}
              className="nb-btn px-3 py-1.5 text-xs"
            >
              Show Hint
            </button>
          )}
          {!solutionLoading && hintActive && (
            <button
              onClick={onHideHint}
              className="nb-btn px-3 py-1.5 text-xs"
            >
              Hide Hint
            </button>
          )}
          {userMoveCount > 0 && !waitingForAutoPlay && (
            <button
              onClick={onReset}
              className="nb-btn px-3 py-1.5 text-xs"
            >
              Reset
            </button>
          )}
          {!solutionLoading && !hideGiveUp && (
            <button
              onClick={onShowSolution}
              className="nb-btn px-3 py-1.5 text-xs"
            >
              Give Up
            </button>
          )}
          {onAnalysisBoard && (
            <button
              onClick={onAnalysisBoard}
              className="nb-btn px-3 py-1.5 text-xs"
              style={{ backgroundColor: 'var(--card-help)' }}
            >
              Analysis board
            </button>
          )}
          {refutationText && (
            <span className="text-xs text-[var(--bad)] dark:text-[var(--bad)] font-medium">
              {refutationText}
            </span>
          )}

          {/* Event problems (WCSC): the way back to the event list stays in
              reach while solving, where Next/Random would otherwise sit. */}
          {onGoHome && onMoreProblems && (
            <div className="ml-auto">
              <button onClick={onMoreProblems} className="nb-btn nb-btn-key px-3 py-1.5 text-xs">
                {moreCategoryLabel || 'Back'} →
              </button>
            </div>
          )}
          {!onGoHome && (
            <div className="fb-solving-nav ml-auto flex items-center gap-1.5">
              {onNextProblem && (
                <button
                  onClick={onNextProblem}
                  className="nb-btn nb-btn-key px-3 py-1.5 text-xs"
                >
                  Next
                </button>
              )}
              {onRandomProblem && (
                <button
                  onClick={onRandomProblem}
                  className="nb-btn px-3 py-1.5 text-xs"
                  title="Random problem"
                >
                  Random
                </button>
              )}
            </div>
          )}
        </div>
      )}
      {status === 'solving' && askBefore !== undefined && onChangeAskBefore && !solutionLoading && !hideGiveUp && (
        // Right under the buttons it guards. A checkbox, in the ordinary
        // weight: a setting to be read, not a footnote. In rated play the
        // first move is asked about too, but only while the rating is at
        // stake -- "(while it counts)" is there so that nobody who slipped
        // and was not asked thinks the setting is broken.
        <label className="fb-confirm-row flex items-center gap-2 text-sm text-[var(--ink)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={askBefore}
            onChange={(e) => onChangeAskBefore(e.target.checked)}
            className="w-4 h-4 accent-[var(--ink)]"
          />
          {ratedDifficulty && onChangeDifficulty ? 'Ask before the first move (while it counts) and Give up' : 'Ask before Give up'}
        </label>
      )}

      {/* Viewing solution */}
      {status === 'viewing' && (
        <div className="fb-done-row flex items-center justify-between">
          <div className="flex items-center gap-2">
            {onAnalyze && (
              <button
                onClick={onAnalyze}
                className={`nb-btn px-2.5 py-1.5 text-xs ${
                  analysisActive ? 'bg-[var(--ink)] text-[var(--surface)]' : ''
                }`}
              >
                {analyzing ? '...' : analysisActive ? 'Stop' : 'Engine'}
              </button>
            )}
            {onToggleLine && (
              <button
                onClick={onToggleLine}
                className={`nb-btn px-2.5 py-1.5 text-xs ${
                  lineShown ? 'bg-[var(--ink)] text-[var(--surface)]' : ''
                }`}
              >
                {lineShown ? 'Hide line' : 'Show line'}
              </button>
            )}
            {lichessAnalysisUrl && (
              <a href={lichessAnalysisUrl} target="_blank" rel="noopener noreferrer"
                className="nb-btn px-2.5 py-1.5 text-xs">
                Lichess ↗
              </a>
            )}
            {onPlayEngine && (
              <button onClick={onPlayEngine} className="nb-btn nb-btn-key px-4 py-2 text-sm">
                Play vs engine
              </button>
            )}
            {stockfishLoading && (
              <span className="text-xs text-gray-400">Loading Stockfish...</span>
            )}
            {analysisResult && !analyzing && (
              <span className="text-xs text-[var(--ink)] dark:text-[var(--ink)]">{analysisResult}</span>
            )}
            {tablebaseNote && (
              <span className="text-xs font-bold text-[var(--ink)]">{tablebaseNote}</span>
            )}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {!hideTryAgain && (
              <button
                onClick={onReset}
                className="nb-btn px-3 py-1.5 text-xs"
                title={tryAgainTitle}
              >
                {tryAgainLabel}
              </button>
            )}
            {onGoHome ? (
              <>
                <button
                  onClick={onGoHome}
                  className="nb-btn px-4 py-2 text-sm"
                >
                  Home
                </button>
                {onMoreProblems && (
                  <button
                    onClick={onMoreProblems}
                    className="nb-btn nb-btn-key px-5 py-2 text-sm"
                  >
                    {moreCategoryLabel || 'More Problems'} →
                  </button>
                )}
              </>
            ) : (
              <>
                {onBackToRated && (
                  <button
                    onClick={onBackToRated}
                    className="nb-btn nb-btn-key px-5 py-2 text-sm"
                  >
                    Back to Rated
                  </button>
                )}
                {onNextProblem && (
                  <button
                    onClick={onNextProblem}
                    className="nb-btn nb-btn-key px-5 py-2 text-sm"
                  >
                    Next
                  </button>
                )}
                {onRandomProblem && (
                  <button
                    onClick={onRandomProblem}
                    className="nb-btn px-3 py-2 text-sm"
                    title="Random problem"
                  >
                    Random
                  </button>
                )}
              </>
            )}
          </div>
          {(onPrevDaily || onNextDaily) && (
            <div className="flex items-center justify-center gap-3 mt-1">
              {onPrevDaily && (
                <button onClick={onPrevDaily} className="nb-btn px-3 py-1.5 text-xs">
                  Previous
                </button>
              )}
              {onNextDaily && (
                <button onClick={onNextDaily} className="nb-btn px-3 py-1.5 text-xs">
                  Next
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* The way to say a problem misbehaved. It sits under both decided
          states rather than inside either: what gets reported is the same
          whether the solve went through or not, and while solving there is
          nothing to tell a broken problem from a hard one. */}
      {onReportIssue && (status === 'correct' || status === 'viewing') && (
        <div className="flex justify-end">
          <button
            onClick={onReportIssue}
            className="nb-btn px-3 py-1.5 text-xs"
          >
            {/* The button is the signpost, so it says plainly what kind of
                button it is; the sheet it opens does the talking. */}
            ⚠ Bug report
          </button>
        </div>
      )}
    </div>
  );
}
