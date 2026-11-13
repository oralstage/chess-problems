/**
 * Glicko-2 Rating System
 * Reference: Mark E. Glickman, "Example of the Glicko-2 system" (2013)
 *
 * Each solve is treated as a single-game rating period.
 * Player vs Problem: score 1.0 = perfect solve, 0.0 = fail.
 */

export interface Glicko2Rating {
  rating: number;
  rd: number;
  vol: number;
}

// System constant — controls volatility change speed (0.3–1.2 typical)
const TAU = 0.5;
const CONVERGENCE_TOLERANCE = 1e-6;
const SCALE = 173.7178; // 400 / ln(10)

/** Convert Glicko-2 rating to internal mu scale */
function toMu(rating: number): number {
  return (rating - 1500) / SCALE;
}

/** Convert Glicko-2 RD to internal phi scale */
function toPhi(rd: number): number {
  return rd / SCALE;
}

/** Convert internal mu back to rating */
function fromMu(mu: number): number {
  return mu * SCALE + 1500;
}

/** Convert internal phi back to RD */
function fromPhi(phi: number): number {
  return phi * SCALE;
}

/** g(phi) function */
function g(phi: number): number {
  return 1 / Math.sqrt(1 + 3 * phi * phi / (Math.PI * Math.PI));
}

/** E(mu, mu_j, phi_j) — expected score */
function E(mu: number, muJ: number, phiJ: number): number {
  return 1 / (1 + Math.exp(-g(phiJ) * (mu - muJ)));
}

/**
 * Update a rating after a single game.
 *
 * @param player - Current rating of the entity being updated
 * @param opponent - Rating of the opponent { rating, rd }
 * @param score - Game result: 1.0 (win), 0.5 (draw), 0.0 (loss)
 * @returns Updated rating
 */
export function updateRating(
  player: Glicko2Rating,
  opponent: { rating: number; rd: number },
  score: number
): Glicko2Rating {
  const mu = toMu(player.rating);
  const phi = toPhi(player.rd);
  const sigma = player.vol;

  const muJ = toMu(opponent.rating);
  const phiJ = toPhi(opponent.rd);

  const gPhiJ = g(phiJ);
  const eVal = E(mu, muJ, phiJ);

  // Step 3: Compute estimated variance v
  const v = 1 / (gPhiJ * gPhiJ * eVal * (1 - eVal));

  // Step 4: Compute delta
  const delta = v * gPhiJ * (score - eVal);

  // Step 5: Determine new volatility sigma' (Illinois algorithm)
  const a = Math.log(sigma * sigma);
  const tau2 = TAU * TAU;

  function f(x: number): number {
    const ex = Math.exp(x);
    const phi2 = phi * phi;
    const num1 = ex * (delta * delta - phi2 - v - ex);
    const den1 = 2 * (phi2 + v + ex) * (phi2 + v + ex);
    return num1 / den1 - (x - a) / tau2;
  }

  let A = a;
  let B: number;
  if (delta * delta > phi * phi + v) {
    B = Math.log(delta * delta - phi * phi - v);
  } else {
    let k = 1;
    while (f(a - k * TAU) < 0) k++;
    B = a - k * TAU;
  }

  let fA = f(A);
  let fB = f(B);

  while (Math.abs(B - A) > CONVERGENCE_TOLERANCE) {
    const C = A + (A - B) * fA / (fB - fA);
    const fC = f(C);
    if (fC * fB <= 0) {
      A = B;
      fA = fB;
    } else {
      fA = fA / 2;
    }
    B = C;
    fB = fC;
  }

  const newSigma = Math.exp(A / 2);

  // Step 6: Update phi to new pre-rating period value
  const phiStar = Math.sqrt(phi * phi + newSigma * newSigma);

  // Step 7: Update phi and mu
  const newPhi = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const newMu = mu + newPhi * newPhi * gPhiJ * (score - eVal);

  return {
    rating: fromMu(newMu),
    rd: fromPhi(newPhi),
    vol: newSigma,
  };
}

/** Default starting rating */
export function defaultRating(): Glicko2Rating {
  return { rating: 800, rd: 350, vol: 0.06 };
}

/**
 * Map a problem to a Glicko-2 rating based on move count, piece count, and solution length.
 *
 * Formula: 600 + seedMoveTerm(moveCount) + pieceCount * 50 + min(solutionLen/10, 50)
 * Each piece adds ~50 rating points. Each extra move adds ~300 up to #4
 * (s#6 for selfmates), 50 past it — see seedMoveTerm.
 *
 * Examples (#2): 3pc=750, 6pc=900, 10pc=1100, 14pc=1300
 * Examples (#3): 3pc=1050, 6pc=1200, 10pc=1400
 *
 * Also accepts difficultyScore as fallback (legacy).
 */
/**
 * Spread apart problems that share a move and piece count.
 *
 * difficultyScore carries a solution-length term of its own, but it is capped at
 * +50, which is far too narrow: inside a single (moveCount, pieceCount) bucket
 * real solutions run from ~10 to ~2000 characters — a branchy problem and a
 * one-liner currently land on the exact same rating. A log scale turns that 200x
 * range into about half a move-step of rating: enough to break the tie, not
 * enough to overturn the move/piece ordering.
 */
function solutionSpread(solutionLength: number | undefined, perDoubling: number, lo: number, hi: number): number {
  if (!solutionLength || solutionLength <= 0) return 0;
  return Math.max(lo, Math.min(hi, perDoubling * Math.log2(solutionLength / 200)));
}

/**
 * A study's starting rating. Studies have no move count in their
 * stipulation ("+", "="), so the length is the White moves on the solution's
 * main line. 300 a move, as the mate formula has, would put the middle study
 * (eight moves) at 2,400; 120 a move with the same 50 a piece puts the
 * studies of the 2026 solving sets level with the other problems of their
 * set (ISC Cat 3 about 1,300, Cat 2 about 1,600, Cat 1 and the WCSC about
 * 2,000). The base, 360, makes the lightest study the pool takes (two White
 * moves, four pieces) 800, a new player's rating. Past twenty moves length
 * stops counting.
 */
export function studyRating(whiteMoves: number, pieceCount: number): number {
  // One White move rates as a mate in one does (300 + 50 a piece).
  if (whiteMoves <= 1) return 300 + 50 * pieceCount;
  return Math.min(3200, 360 + 120 * Math.min(whiteMoves, 20) + 50 * pieceCount);
}

/**
 * What the length adds to a mate's starting rating. 300 a move up to a knee,
 * 50 a move past it: #4 for direct mates and helpmates, #6 for selfmates.
 *
 * 300 a move all the way put a #7 near 3,000, above every player, so nobody
 * met it and its rating never moved. The results of 59 World Solving Cup
 * events (2023-26, 426 direct mates, 142 helpmates, 141 selfmates, a problem's
 * difficulty read from who got full marks) say where length stops counting:
 * direct mates are as hard at #4 as at #7 and more, helpmates climb about 50
 * a move from h#4, selfmates keep climbing 200-290 a move up to s#6. 50 a
 * move past the knee keeps a longer problem above a shorter one of the same
 * material and leaves the nine-movers within a player's reach; a start that
 * is too low is put right by the first solvers who fail it. Contests stop at
 * nine moves; ten and more is where the rated length menu has its own choice.
 */
const LENGTH_KNEE: Record<string, number> = { direct: 4, help: 4, self: 6 };
export function seedMoveTerm(moveCount: number, genre?: string): number {
  const knee = LENGTH_KNEE[genre || 'direct'] ?? 4;
  return 300 * (Math.min(moveCount, knee) - 2) + 50 * Math.max(0, moveCount - knee);
}

export function difficultyToRating(difficultyScore: number, moveCount?: number, pieceCount?: number, genre?: string, solutionLength?: number): number {
  if (moveCount != null && pieceCount != null) {
    // difficultyScore is built in scripts/fetch-problems.ts as
    //   genreBase + moveCount*100 + pieceCount*2 + min(solutionLen/10, 50)
    // so the genre offset has to come off too, or the leftover is >= 500 for
    // help and >= 1000 for self and the term below pins to its +50 cap.
    const genreBase = genre === 'help' ? 500 : genre === 'self' ? 1000 : 0;
    const solutionComponent = Math.min((difficultyScore - genreBase - moveCount * 100 - pieceCount * 2) * 5, 50);
    // Same weights for every genre: move count and material carry the difficulty,
    // the solution term only breaks ties between problems that match on both.
    // Genre averages are left where they fall (self runs high because selfmates in
    // this collection are simply longer) — the pools are rated separately, so there
    // is nothing to normalise against.
    const rating = 600 + seedMoveTerm(moveCount, genre) + pieceCount * 50
      + Math.max(0, solutionComponent) + solutionSpread(solutionLength, 8, -25, 25);
    // No lower clamp: a floor of 600 collapsed every light #1 onto one value
    // (3 pieces computed 505 and 4 pieces 555, and both came out 600).
    return Math.min(3200, rating);
  }
  // Fallback: estimate from difficultyScore alone
  return Math.max(600, Math.min(3200, 700 + (difficultyScore - 200) * 7));
}
