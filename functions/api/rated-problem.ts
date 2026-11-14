/**
 * GET /api/rated-problem
 *
 * Matchmaking endpoint for Rated mode.
 * Returns a random problem matched to the player's rating.
 * All problem ratings are stored in problem_ratings table (pre-populated with initial values).
 *
 * Query params:
 *   rating     - player's current Glicko-2 rating
 *   sessionId  - session ID to exclude already-solved problems
 *   genre      - which rated pool to draw from (direct | self | help | study), default direct
 *   moves      - 2 | 3 | 4 | 10: only problems of that length. 4 is four to
 *                nine moves, the lengths solving contests set (none of 59
 *                World Solving Cup events, 2023-26, went past nine); 10 is
 *                ten or more, for the solver who asks for the long ones. 4
 *                used to mean "four or more": a page loaded before the split
 *                still sends 4 for its "#4+", and gets four to nine. 2 is
 *                two or fewer, so the mate-in-ones — the entry rung for a
 *                player who cannot yet solve a #2, rated 450-900 — still
 *                reach the player who picked #2 because #3 is too hard. Ignored
 *                for studies, which have no length. Absent = any length.
 */

const RATED_GENRES = ['direct', 'self', 'help', 'study'];

import { addFairyExclusion } from './fairy-filter';
import { UNFIT_EXCLUSIONS } from './unfit-problems';


function buildProblem(row: Record<string, unknown>, problemRating: number) {
  return {
    id: row.id,
    fen: row.fen,
    authors: JSON.parse(row.authors as string),
    sourceName: row.source_name,
    sourceYear: row.source_year,
    stipulation: row.stipulation,
    moveCount: row.move_count,
    genre: row.genre,
    difficulty: row.difficulty,
    difficultyScore: row.difficulty_score,
    pieceCount: row.piece_count,
    keywords: JSON.parse(row.keywords as string),
    award: row.award,
    solutionText: row.solution_text,
    problemRating,
  };
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const params = url.searchParams;

  const rating = parseFloat(params.get('rating') || '800') || 800;
  const sessionId = params.get('sessionId') || '';
  const dev = params.get('dev') === '1' ? 1 : 0;
  const genreParam = params.get('genre') || 'direct';
  const genre = RATED_GENRES.includes(genreParam) ? genreParam : 'direct';
  const movesParam = params.get('moves') || '';
  const moves = genre !== 'study' && ['2', '3', '4', '10'].includes(movesParam) ? Number(movesParam) : null;

  // Get IDs of problems already attempted by this session (from STATS_DB).
  // Capped at the most recent 4000: the NOT IN list is interpolated into the
  // SQL text, and an unbounded list would eventually exceed D1's statement
  // size limit (~12k+ solves), permanently breaking matchmaking for that
  // session. Re-serving a problem solved long ago is acceptable.
  let solvedIds: number[] = [];
  if (sessionId) {
    const rows = await context.env.STATS_DB.prepare(
      `SELECT problem_id, MAX(created_at) AS last_at FROM solve_events
       WHERE session_id = ? AND (genre = ? OR genre = '')
       GROUP BY problem_id
       ORDER BY last_at DESC
       LIMIT 4000`
    ).bind(sessionId, genre).all<{ problem_id: number }>();
    solvedIds = rows.results.map(r => r.problem_id).filter(id => Number.isInteger(id));
  }

  const excludeClause = solvedIds.length > 0
    ? `AND problem_id NOT IN (${solvedIds.join(',')})`
    : '';

  // With a length asked for, the search is centred where that length lives.
  // The seed rating is 600 + 300 a move past two + 50 a man (+0..75) up to
  // #4 (s#6 for selfmates) and 50 a move from there (src/utils/glicko2.ts
  // seedMoveTerm), so a #4 with four men starts at 1400 and no #2 climbs
  // past about 2200: a player at 900 asking for #4-9 finds nothing near
  // 900, and one at 2700 asking for #2 nothing near 2700. They asked for the length; the nearest such problems are the
  // right answer, so the centre is clamped into the length's own span and
  // the usual bands open from there. The rating maths copes with the
  // mismatch (little lost, much gained). The wider bands at the end are
  // the safety net for a pool thinner than the seed suggests.
  // #2 takes in the mate-in-ones, so its floor is theirs. Ten and more
  // start the search at 1700: that is where the lightest of them sit once
  // the long problems are re-seeded at +50 a move past the fourth, and until
  // then (every one of them is at the 3200 cap) the last resort below finds
  // them wherever they are.
  const LENGTH_FLOOR = !moves ? -Infinity
    : moves === 10 ? 1700
    : 600 + ((moves === 2 ? 1 : moves) - 2) * 300 + 4 * 50;
  const LENGTH_CEIL = moves && moves < 4 ? 600 + (moves - 2) * 300 + 32 * 50 + 75 : Infinity;
  const centre = Math.min(Math.max(rating, LENGTH_FLOOR), LENGTH_CEIL);
  const ranges = moves ? [50, 100, 150, 200, 250, 300, 400, 600, 800, 1200] : [50, 100, 150, 200, 250, 300, 400];

  // Random pick via a pivot seek, not ORDER BY RANDOM(): RANDOM() has to read
  // every row in the rating band (~60k for a mid-rating player) on every
  // request, which alone would burn through the D1 daily read quota at a few
  // dozen fetches. Instead: draw a uniform pivot inside the band, index-seek
  // up from it, and wrap around below the pivot when it lands near the top.
  // Randomness moves into the pivot; reads drop to <= 2x CANDIDATES rows. The
  // slight density bias (problems in sparse rating regions are picked a bit
  // more often) is harmless for matchmaking.
  const CANDIDATES = 50;

  // With a length asked for, one pivot is not enough: the lengths live at
  // different heights (a #2 around 600-1300 by its seed, a #4 from 1400 up),
  // so a pivot dropped at random in a wide band mostly lands among the other
  // lengths, and the fifty rows above it hold none of the one wanted. So the
  // band is cut into STRATA equal parts, a pivot dropped in each, and
  // STRATUM_ROWS taken above each: the top of the band, where the long ones
  // are, always gets a pivot. The problem_ratings table has no move_count
  // (the two tables are in different databases), so the sieve below is the
  // only place the length can be read.
  const STRATA = 3;
  const STRATUM_ROWS = 100;

  // The ten-and-more search ends with a look at the top of the pool: the
  // long problems are the highest-rated rows a pool has, so when no band
  // around the player reached one, the nearest are up there.
  const passes: (number | 'top')[] = moves === 10 ? [...ranges, 'top'] : ranges;

  for (const range of passes) {
    const minRating = range === 'top' ? -Infinity : centre - range;
    const maxRating = range === 'top' ? Infinity : centre + range;

    // genre has to be filtered here, not just on the problems table below: the
    // three pools share this table, and direct alone is ~75% of it, so an
    // unfiltered pick would hand back mostly wrong-genre candidates and 404.
    const pool: { problem_id: number; rating: number }[] = [];
    if (range === 'top') {
      pool.push(...(await context.env.STATS_DB.prepare(
        `SELECT problem_id, rating FROM problem_ratings
         WHERE dev = ? AND genre = ? ${excludeClause}
         ORDER BY rating DESC
         LIMIT ?`
      ).bind(dev, genre, STRATA * STRATUM_ROWS).all<{ problem_id: number; rating: number }>()).results);
    } else if (moves) {
      const seen = new Set<number>();
      for (let i = 0; i < STRATA; i++) {
        const lo = minRating + (maxRating - minRating) * i / STRATA;
        const hi = minRating + (maxRating - minRating) * (i + 1) / STRATA;
        const pivot = lo + Math.random() * (hi - lo);
        const rows = (await context.env.STATS_DB.prepare(
          `SELECT problem_id, rating FROM problem_ratings
           WHERE dev = ? AND genre = ? AND rating >= ? AND rating <= ? ${excludeClause}
           ORDER BY rating ASC
           LIMIT ?`
        ).bind(dev, genre, pivot, maxRating, STRATUM_ROWS).all<{ problem_id: number; rating: number }>()).results;
        for (const r of rows) if (!seen.has(r.problem_id)) { seen.add(r.problem_id); pool.push(r); }
      }
    } else {
      const pivot = minRating + Math.random() * (maxRating - minRating);
      pool.push(...(await context.env.STATS_DB.prepare(
        `SELECT problem_id, rating FROM problem_ratings
         WHERE dev = ? AND genre = ? AND rating >= ? AND rating <= ? ${excludeClause}
         ORDER BY rating ASC
         LIMIT ?`
      ).bind(dev, genre, pivot, maxRating, CANDIDATES).all<{ problem_id: number; rating: number }>()).results);

      if (pool.length < CANDIDATES) {
        const below = await context.env.STATS_DB.prepare(
          `SELECT problem_id, rating FROM problem_ratings
           WHERE dev = ? AND genre = ? AND rating >= ? AND rating < ? ${excludeClause}
           ORDER BY rating DESC
           LIMIT ?`
        ).bind(dev, genre, minRating, pivot, CANDIDATES - pool.length).all<{ problem_id: number; rating: number }>();
        pool.push(...below.results);
      }
    }

    if (pool.length === 0) continue;

    // Fisher-Yates shuffle so the handful we verify below is a fair draw
    // from the candidate window.
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    // Fetch problem data from main DB, one statement per candidate, each
    // `WHERE id = ?` -- a lookup by rowid, which reads one row. The
    // statements go to D1 in batches (one round trip each), in the shuffled
    // order, and the first that passes the checks below is the pick.
    //
    // !! Never fold these into one `WHERE id IN (...)` with the genre and
    // length conditions beside it. That was deployed on 2026-10-27, and D1's
    // planner chose idx_genre_moves_diff over the rowid lookup: 135k rows
    // for a #3 request, 408k for a plain one, 6.6M rows in 39 calls, the
    // day's quota gone and the site down until the reset. A local SQLite
    // chose the rowid for the same statement, so the local plan proves
    // nothing; only `id = ?` is known to read one row on D1.
    //
    // Five candidates are plenty when any length will do; with a length
    // asked for, most of the band is the other lengths, so up to
    // SIEVE_MAX of the strata's rows are tried.
    //
    // move_count >= 1: mate-in-1 is the entry rung for players who cannot yet
    // solve a #2. Only sound ones are reachable — the task/record problems that
    // list a dozen alternative keys, and the twins, were removed from
    // problem_ratings, so nothing filters them here.
    // Shortmate, joke, retractor, unsound, plagiat, YACPDB's flags and the
    // generated unplayable lists: the same problems the daily keeps out of
    // its pick (unfit-problems.ts holds the list and why each is on it).
    // A study's stipulation ("+", "=") has no length, so its move_count is
    // 0; the study pool was seeded only with studies that play through
    // (scripts/seed-study-ratings.ts).
    const SIEVE_MAX = 120;
    const BATCH = 40;
    const candidates = moves ? pool.slice(0, SIEVE_MAX) : pool.slice(0, 5);
    const lengthCondition = moves == null
      ? (genre === 'study' ? [] : ['move_count >= 1'])
      : moves === 10 ? ['move_count >= 10']
      : moves === 4 ? ['move_count >= 4', 'move_count <= 9']
      : moves === 2 ? ['move_count >= 1', 'move_count <= 2'] : ['move_count = ?'];
    const conditions: string[] = ['id = ?', 'genre = ?', ...lengthCondition, ...UNFIT_EXCLUSIONS];
    const baseBindings: (string | number)[] = [genre, ...(moves === 3 ? [moves] : [])];
    addFairyExclusion(conditions, baseBindings);
    const sql = `SELECT id, fen, authors, source_name, source_year, stipulation, move_count,
              genre, difficulty, difficulty_score, piece_count, keywords, award, solution_text
       FROM problems
       WHERE ${conditions.join(' AND ')}
       LIMIT 1`;

    let row: Record<string, unknown> | null = null;
    for (let i = 0; i < candidates.length && !row; i += BATCH) {
      const chunk = candidates.slice(i, i + BATCH);
      const results = await context.env.DB.batch<Record<string, unknown>>(
        chunk.map(c => context.env.DB.prepare(sql).bind(c.problem_id, ...baseBindings))
      );
      for (const r of results) {
        const hit = r.results[0];
        if (hit) { row = hit; break; }
      }
    }

    if (row) {
      const rated = candidates.find(c => c.problem_id === row!.id);
      // Solutions live in their own DB; the old column is the fallback.
      try {
        const sol = await context.env.SOLUTIONS_DB.prepare(
          'SELECT solution_text FROM solutions WHERE id = ?'
        ).bind(row.id).first<{ solution_text: string }>();
        if (sol && sol.solution_text) row.solution_text = sol.solution_text;
      } catch { /* fall back */ }
      return Response.json(buildProblem(row, rated?.rating ?? rating));
    }
  }

  return Response.json({ error: 'No problems found in rating range' }, { status: 404 });
};
