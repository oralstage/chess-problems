export type RatedDifficulty = 'very-easy' | 'easy' | 'normal' | 'hard' | 'very-hard'
  | 'contest-1300' | 'contest-1600' | 'contest-2000';

/* Two kinds of setting in one list. The first five are relative: the player's
   own rating moved up or down. The contest levels are absolute: the problems
   a solving contest sets, whatever the player's rating -- a 2,700 who wants
   ISC Cat 1's level, an 800 who wants to stretch to the ISC's easiest
   category. Their centres are this site's ratings of the ISC's three
   categories (ISC 2026: Cat 3 about 1,300, Cat 2 about 1,550, Cat 1 about
   2,050) -- one contest's ladder, and the one anyone can enter. Listed after the others, under their own heading, so a newcomer who
   never opens the menu never meets them. */
export const RATED_RELATIVE: RatedDifficulty[] = ['very-easy', 'easy', 'normal', 'hard', 'very-hard'];
export const RATED_CONTEST: RatedDifficulty[] = ['contest-1300', 'contest-1600', 'contest-2000'];
export const RATED_DIFFICULTIES: RatedDifficulty[] = [...RATED_RELATIVE, ...RATED_CONTEST];

export const RATED_DIFFICULTY_OFFSET: Record<RatedDifficulty, number> = {
  'very-easy': -400,
  'easy': -200,
  'normal': 0,
  'hard': 200,
  'very-hard': 400,
  'contest-1300': 0,
  'contest-1600': 0,
  'contest-2000': 0,
};

export const RATED_CONTEST_CENTRE: Partial<Record<RatedDifficulty, number>> = {
  'contest-1300': 1300,
  'contest-1600': 1600,
  'contest-2000': 2000,
};

export const RATED_DIFFICULTY_LABEL: Record<RatedDifficulty, string> = {
  'very-easy': 'Very Easy',
  'easy': 'Easy',
  'normal': 'Normal',
  'hard': 'Hard',
  'very-hard': 'Very Hard',
  'contest-1300': '1,300 (ISC Cat 3)',
  'contest-1600': '1,600 (ISC Cat 2)',
  'contest-2000': '2,000 (ISC Cat 1)',
};

/** How far a contest level strays from its centre, either way. A contest's
 *  set is not all one height (ISC 2026 Cat 1 ran from 1,548 to 2,800, the
 *  middle half 1,700-2,300), so each problem is drawn from a spread rather
 *  than the band right at the centre. */
export const CONTEST_SPREAD = 300;

/** The rating to ask matchmaking for. Only the number changes: the query the
 *  server runs is the same for every setting. */
export function ratedTarget(d: RatedDifficulty, playerRating: number, random: () => number = Math.random): number {
  const centre = RATED_CONTEST_CENTRE[d];
  if (centre == null) return playerRating + RATED_DIFFICULTY_OFFSET[d];
  return centre + Math.round((random() * 2 - 1) * CONTEST_SPREAD);
}

/** Pre-split key, holding what is now direct's setting. Read, never written. */
const LEGACY_RATED_DIFFICULTY_KEY = 'cp-rated-difficulty';
const RATED_PROBLEM_KEY_PREFIX = 'cp-rated-problem-';
/** Pre-split keys: one slot per difficulty, all of them direct. Read, never written. */
const LEGACY_RATED_PROBLEM_KEY = 'cp-rated-problem';

export type RatedSlotGenre = 'direct' | 'self' | 'help' | 'study';

/* The length a rated pool is narrowed to: any, #2, #3, #4-9 or #10 and more.
   '2' is two moves or fewer: the mate-in-ones stay in for the player who
   picked #2 because #3 is too hard (they rate 450-900, so nobody above that
   sees them). '4' is four to nine -- as far as solving contests go -- and
   keeps the value it had as "#4 and more", so that choice and the problem
   waiting in its slot carry over; '10' is for whoever wants the long ones.
   Per pool, like the difficulty, and for the same reason. Studies have no
   length. */
export type RatedMoves = 'any' | '2' | '3' | '4' | '10';
export const RATED_MOVES: RatedMoves[] = ['any', '2', '3', '4', '10'];
function movesKey(genre: RatedSlotGenre): string {
  return `cp-rated-moves-${genre}`;
}
export function loadRatedMoves(genre: RatedSlotGenre): RatedMoves {
  try {
    const saved = localStorage.getItem(movesKey(genre));
    if (saved && (RATED_MOVES as string[]).includes(saved)) return saved as RatedMoves;
  } catch {}
  return 'any';
}
export function saveRatedMoves(genre: RatedSlotGenre, m: RatedMoves): void {
  try { localStorage.setItem(movesKey(genre), m); } catch {}
}

export const RATED_SLOT_GENRES: RatedSlotGenre[] = ['direct', 'self', 'help', 'study'];

/* One slot per pool, difficulty and length. The length is left off the key
   for "any", so the slots from before the length setting existed stay where
   they are. A slot holds the problem a solver walked away from by switching
   a setting, and switching back finds it again: nobody re-rolls their way
   past a hard problem by flipping a setting and flipping it back. */
export function ratedProblemKey(genre: RatedSlotGenre, d: RatedDifficulty, m: RatedMoves = 'any'): string {
  return `${RATED_PROBLEM_KEY_PREFIX}${genre}-${d}${m === 'any' ? '' : `-m${m}`}`;
}

/* The difficulty offset is per pool. The pools are separate games with separate
   ratings, and a player who wants selfmates easier than their rating has no
   reason to want direct mates easier too — sharing one setting made choosing in
   one pool silently change the other two. */
function difficultyKey(genre: RatedSlotGenre): string {
  return `cp-rated-difficulty-${genre}`;
}

export function loadRatedDifficulty(genre: RatedSlotGenre = 'direct'): RatedDifficulty {
  try {
    const saved = localStorage.getItem(difficultyKey(genre));
    if (saved && (RATED_DIFFICULTIES as string[]).includes(saved)) {
      return saved as RatedDifficulty;
    }
    // Whatever was chosen before the split was chosen for direct mates.
    if (genre === 'direct') {
      const legacy = localStorage.getItem(LEGACY_RATED_DIFFICULTY_KEY);
      if (legacy && (RATED_DIFFICULTIES as string[]).includes(legacy)) {
        return legacy as RatedDifficulty;
      }
    }
  } catch {}
  return 'normal';
}

export function saveRatedDifficulty(genre: RatedSlotGenre, d: RatedDifficulty): void {
  try { localStorage.setItem(difficultyKey(genre), d); } catch {}
}

/** A joke problem asks for a move no board can hold, so it can never be solved
 *  and the slot would hand the same dead end back on every visit. Matchmaking no
 *  longer serves them; this clears out the ones already sitting in a slot. */
function isJokeProblem(data: unknown): boolean {
  const keywords = (data as { keywords?: unknown } | null)?.keywords;
  return Array.isArray(keywords) && keywords.includes('Joke problem');
}

export function loadRatedProblem<T = unknown>(genre: RatedSlotGenre, d: RatedDifficulty, m: RatedMoves = 'any'): T | null {
  try {
    const keys = [ratedProblemKey(genre, d, m)];
    // Everything stored before the split was direct, so only direct inherits it.
    if (genre === 'direct' && m === 'any') {
      keys.push(`${RATED_PROBLEM_KEY_PREFIX}${d}`);
      if (d === 'normal') keys.push(LEGACY_RATED_PROBLEM_KEY);
    }
    for (const key of keys) {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const data = JSON.parse(raw);
      if (isJokeProblem(data)) {
        localStorage.removeItem(key);
        continue;
      }
      return data as T;
    }
  } catch {}
  return null;
}

export function saveRatedProblem<T>(genre: RatedSlotGenre, d: RatedDifficulty, data: T, m: RatedMoves = 'any'): void {
  try { localStorage.setItem(ratedProblemKey(genre, d, m), JSON.stringify(data)); } catch {}
}

/** Clear every slot in one genre — used when that genre's rating moved, which
 *  invalidates the matchmaking that produced its cached problems. */
export function clearRatedProblems(genre: RatedSlotGenre): void {
  try {
    for (const d of RATED_DIFFICULTIES) for (const m of RATED_MOVES) localStorage.removeItem(ratedProblemKey(genre, d, m));
    if (genre === 'direct') {
      for (const d of RATED_DIFFICULTIES) localStorage.removeItem(`${RATED_PROBLEM_KEY_PREFIX}${d}`);
      localStorage.removeItem(LEGACY_RATED_PROBLEM_KEY);
    }
  } catch {}
}

export function clearAllRatedProblems(): void {
  for (const g of RATED_SLOT_GENRES) clearRatedProblems(g);
}

