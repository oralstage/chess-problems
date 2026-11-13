import { tallySolves, type TallyRow } from '../solve-tally';

/**
 * GET /api/solve-stats/:id
 *
 * A problem's statistics, counted in people and from each player's first
 * result only (see solve-tally.ts). Dev records are left out by default.
 *
 * Query params:
 *   ?includeDev=1  — include dev records
 *
 * Response: {
 *   problemId: number,
 *   players: number,     // played a move, or gave up without one
 *   solved: number,      // players whose first result was a solve
 *   movesByNumber: { moveNumber, moves: { move, count, correct }[] }[],
 *   // the same two numbers under the names older builds of the app read:
 *   totalAttempts, uniqueSolvers (= players), correctCount, firstTrySolved (= solved)
 * }
 */
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const id = Number(context.params.id);
  if (!id || isNaN(id)) {
    return Response.json({ error: 'Invalid problem ID' }, { status: 400 });
  }

  const url = new URL(context.request.url);
  const includeDev = url.searchParams.get('includeDev') === '1';
  const devFilter = includeDev ? '' : ' AND dev = 0';

  // This problem's moves and results. Both conditions sit on
  // idx_analytics_problem (problem_id, event_name), so only this problem's
  // rows are read -- the same rows the previous version grouped in SQL.
  const events = await context.env.STATS_DB.prepare(
    `SELECT id, event_name, session_id,
            json_extract(data, '$.san') as move,
            json_extract(data, '$.moveNumber') as move_num
     FROM analytics_events
     WHERE problem_id = ?
       AND event_name IN ('move_correct', 'move_wrong', 'problem_solved', 'problem_gave_up')${devFilter}`
  ).bind(id).all<TallyRow>();

  // Sessions an admin has taken out of the statistics. The mark lives on
  // solve_events (idx_solve_problem_full: problem_id, excluded, dev).
  const excluded = await context.env.STATS_DB.prepare(
    'SELECT DISTINCT session_id FROM solve_events WHERE problem_id = ? AND excluded = 1'
  ).bind(id).all<{ session_id: string }>();

  const tally = tallySolves(
    events.results || [],
    new Set((excluded.results || []).map(r => r.session_id)),
  );

  return Response.json({
    problemId: id,
    players: tally.players,
    solved: tally.solved,
    movesByNumber: tally.movesByNumber,
    totalAttempts: tally.players,
    uniqueSolvers: tally.players,
    correctCount: tally.solved,
    firstTrySolved: tally.solved,
  }, {
    headers: { 'Cache-Control': 'public, max-age=300' },
  });
};
