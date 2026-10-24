/**
 * POST /api/rating-event
 *
 * Record a Glicko-2 rating event (player vs problem).
 * Updates the problem's rating server-side.
 * Deduplicates by (problem_id, session_id) — first attempt only.
 *
 * Body: {
 *   problemId: number,
 *   sessionId: string,
 *   score: number,          // 1.0 (perfect solve) or 0.0 (fail)
 *   playerRating: number,
 *   playerRd: number,
 * }
 */

import { updateRating, type Glicko2Rating } from '../utils/glicko2';

interface RatingEventBody {
  problemId: number;
  sessionId: string;
  dev?: boolean;
  score: number;
  playerRating: number;
  playerRd: number;
  playerVol?: number;
  genre?: string;
}

const RATED_GENRES = ['direct', 'self', 'help', 'study'];

// Rate limiting (per-isolate)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return false;
  }
  entry.count++;
  return entry.count > 60;
}

/** Get problem rating from problem_ratings table */
async function getProblemRating(env: Env, problemId: number, dev: number): Promise<Glicko2Rating> {
  const row = await env.STATS_DB.prepare(
    'SELECT rating, rd, volatility FROM problem_ratings WHERE problem_id = ? AND dev = ?'
  ).bind(problemId, dev).first<{ rating: number; rd: number; volatility: number }>();

  if (row) {
    return { rating: row.rating, rd: row.rd, vol: row.volatility };
  }

  // Fallback for problems not yet in problem_ratings (e.g. fairy, study)
  return { rating: 1500, rd: 350, vol: 0.06 };
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const ip = context.request.headers.get('CF-Connecting-IP') || 'unknown';
  if (isRateLimited(ip)) {
    return Response.json({ error: 'Rate limited' }, { status: 429 });
  }

  let body: RatingEventBody;
  try {
    body = await context.request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // Validate
  if (!body.problemId || typeof body.problemId !== 'number') {
    return Response.json({ error: 'problemId is required' }, { status: 400 });
  }
  if (!body.sessionId || typeof body.sessionId !== 'string' || body.sessionId.length > 64) {
    return Response.json({ error: 'sessionId is required' }, { status: 400 });
  }
  if (body.score !== 0 && body.score !== 1) {
    return Response.json({ error: 'score must be 0 or 1' }, { status: 400 });
  }
  if (
    typeof body.playerRating !== 'number' || !Number.isFinite(body.playerRating) ||
    typeof body.playerRd !== 'number' || !Number.isFinite(body.playerRd)
  ) {
    return Response.json({ error: 'playerRating and playerRd required' }, { status: 400 });
  }

  // Sanity bounds — these values feed the shared problem_ratings table via
  // updateRating, so clamp them the same way save-rating.ts clamps its inputs
  const playerRating = Math.max(0, Math.min(4000, body.playerRating));
  const playerRd = Math.max(20, Math.min(400, body.playerRd));

  const dev = body.dev ? 1 : 0;
  const genre = body.genre && RATED_GENRES.includes(body.genre) ? body.genre : 'direct';

  // Get current problem rating
  const problemRating = await getProblemRating(context.env, body.problemId, dev);

  // Try to insert rating event (PK dedup: problem_id + session_id + dev)
  try {
    await context.env.STATS_DB.prepare(
      `INSERT INTO rating_events (problem_id, session_id, dev, score, player_rating, player_rd, problem_rating, problem_rd, genre)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(
      body.problemId,
      body.sessionId,
      dev,
      body.score,
      playerRating,
      playerRd,
      problemRating.rating,
      problemRating.rd,
      genre,
    ).run();
  } catch (e: unknown) {
    // PRIMARY KEY conflict = duplicate (same person, same problem)
    if (e instanceof Error && e.message.includes('UNIQUE')) {
      return Response.json({
        ok: true,
        duplicate: true,
        problemRating: { rating: problemRating.rating, rd: problemRating.rd },
      });
    }
    throw e;
  }

  // Staging and dev-mode sessions never move a problem's rating. The event is
  // still recorded and the player's own rating still moves, so matchmaking behaves
  // exactly as it does in production — but testing a build must not quietly
  // rewrite the seeded ratings the test is being run against. Production traffic
  // is dev = 0 and is unaffected.
  if (dev === 1) {
    return Response.json({
      ok: true,
      problemRatingFrozen: true,
      problemRating: { rating: problemRating.rating, rd: problemRating.rd },
    });
  }

  // Update the problem's rating (problem "plays" against the player with inverted score).
  // The player's own rating is mirrored separately by the client via /api/save-rating —
  // we never recompute it server-side, so client and server stay in lockstep.
  const problemScore = 1 - body.score;
  const newProblemRating = updateRating(
    problemRating,
    { rating: playerRating, rd: playerRd },
    problemScore,
  );

  await context.env.STATS_DB.prepare(
    `INSERT INTO problem_ratings (problem_id, dev, rating, rd, volatility, solve_count, updated_at, genre)
     VALUES (?, ?, ?, ?, ?, 1, datetime('now'), ?)
     ON CONFLICT(problem_id, dev) DO UPDATE SET
       rating = ?, rd = ?, volatility = ?,
       solve_count = solve_count + 1,
       updated_at = datetime('now')`
  ).bind(
    body.problemId, dev,
    newProblemRating.rating, newProblemRating.rd, newProblemRating.vol, genre,
    newProblemRating.rating, newProblemRating.rd, newProblemRating.vol,
  ).run();

  return Response.json({
    ok: true,
    problemRating: { rating: newProblemRating.rating, rd: newProblemRating.rd },
  }, { status: 201 });
};
