/**
 * The per-problem statistics, counted in people.
 *
 * Every number is taken from one record -- the moves and the results in
 * analytics_events -- and from each player's FIRST result only: what they
 * played until they solved it or gave up. Moves made afterwards (Try again,
 * walking through the other defences, coming back another day) are not
 * counted. A move is counted once per player however often they played it,
 * so the count beside a move can never exceed the players, and the players
 * who solved are a subset of those who played the key.
 */

export interface TallyRow {
  id: number;
  event_name: string;
  session_id: string;
  /** json_extract(data, '$.san') -- null on the result rows. */
  move: string | null;
  /** json_extract(data, '$.moveNumber') */
  move_num: number | null;
}

export interface Tally {
  players: number;
  solved: number;
  movesByNumber: { moveNumber: number; moves: { move: string; count: number; correct: boolean }[] }[];
}

const MOVES = new Set(['move_correct', 'move_wrong']);
const RESULTS = new Set(['problem_solved', 'problem_gave_up']);

/** One player's rows, oldest first -> the moves that count and how it ended. */
function firstAttempt(rows: TallyRow[]): { moves: TallyRow[]; solved: boolean; finished: boolean } {
  const end = rows.findIndex(r => RESULTS.has(r.event_name));
  if (end >= 0) {
    return {
      moves: rows.slice(0, end).filter(r => MOVES.has(r.event_name)),
      solved: rows[end].event_name === 'problem_solved',
      finished: true,
    };
  }
  // No result on record: someone who left mid-solve, or a board that sent its
  // moves but not how the solve ended (the embedded board did, until it began
  // reporting results). The attempt then ends where the move numbers start
  // over -- Try again, or Reset -- and counts as solved when its last move
  // was a correct mating move.
  const played = rows.filter(r => MOVES.has(r.event_name));
  let stop = played.length;
  for (let i = 1; i < played.length; i++) {
    if ((played[i].move_num || 1) < (played[i - 1].move_num || 1)) { stop = i; break; }
  }
  const moves = played.slice(0, stop);
  const last = moves[moves.length - 1];
  const solved = !!last && last.event_name === 'move_correct' && /#$/.test(last.move || '');
  return { moves, solved, finished: false };
}

export function tallySolves(rows: TallyRow[], excludedSessions: ReadonlySet<string> = new Set()): Tally {
  const bySession = new Map<string, TallyRow[]>();
  for (const r of [...rows].sort((a, b) => a.id - b.id)) {
    if (excludedSessions.has(r.session_id)) continue;
    if (!MOVES.has(r.event_name) && !RESULTS.has(r.event_name)) continue;
    const list = bySession.get(r.session_id);
    if (list) list.push(r); else bySession.set(r.session_id, [r]);
  }

  let players = 0;
  let solved = 0;
  // move number -> move -> who played it, and whether it was ever right / wrong
  const byNumber = new Map<number, Map<string, { who: Set<string>; right: boolean; wrong: boolean }>>();

  for (const [session, list] of bySession) {
    const attempt = firstAttempt(list);
    if (attempt.moves.length === 0 && !attempt.finished) continue;
    players++;
    if (attempt.solved) solved++;
    for (const m of attempt.moves) {
      if (!m.move) continue;
      const num = m.move_num || 1;
      let moves = byNumber.get(num);
      if (!moves) byNumber.set(num, moves = new Map());
      let entry = moves.get(m.move);
      if (!entry) moves.set(m.move, entry = { who: new Set(), right: false, wrong: false });
      entry.who.add(session);
      if (m.event_name === 'move_correct') entry.right = true; else entry.wrong = true;
    }
  }

  const movesByNumber = [...byNumber.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([moveNumber, moves]) => ({
      moveNumber,
      moves: [...moves.entries()]
        .map(([move, e]) => ({ move, count: e.who.size, correct: e.right && !e.wrong }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10),
    }));

  return { players, solved, movesByNumber };
}
