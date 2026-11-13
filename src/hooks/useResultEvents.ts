import { useEffect, useRef } from 'react';
import { trackEvent } from '../services/api';
import type { ChessProblem } from '../types';

/**
 * Report how a solve ended -- solved, or given up -- from the boards that live
 * outside the site (the embedded board, the one-problem page).
 *
 * Their moves already reach the statistics through useProblem. Without the
 * result beside them the statistics cannot tell where a player's first
 * attempt stops, and every Try again after it was counted as more moves.
 *
 * Sent on the step out of solving, so once per attempt, and never for a
 * board that opens already showing its answer. Only for problems the site
 * knows by number, and only while the moves themselves are being recorded
 * (`enabled` is off on a twin other than the first, whose moves are not).
 */
export function useResultEvents(
  problem: { status: string; problem: ChessProblem | null },
  enabled = true,
): void {
  const status = problem.status;
  const id = problem.problem?.id ?? 0;
  const genre = problem.problem?.genre;
  const prevRef = useRef<{ status: string; id: number }>({ status, id });

  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = { status, id };
    if (!enabled || id <= 0 || prev.id !== id || prev.status !== 'solving') return;
    if (status === 'correct') trackEvent('problem_solved', id, { genre });
    else if (status === 'viewing') trackEvent('problem_gave_up', id, { genre });
  }, [status, id, genre, enabled]);
}
