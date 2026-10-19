import { useEffect, useRef, useState } from 'react';
import { Chessboard } from 'react-chessboard';
import { pieceCountParts } from '../utils/pieceCount';
import type { Category, ChessProblem } from '../types';
import { loadRatedDifficulty, loadRatedProblem as loadRatedProblemSlot } from '../utils/ratedDifficulty';
import type { RatedGenre } from '../services/api';
import { buildRequestUrl, handoffAnswered } from '../utils/domainHandoff';
import './home-arcade.css';

/* The pixel-type home page being tried on the pixel-redesign branch. Same data
   and the same handlers as ModeSelector; only the look is new. */

interface HomeArcadeProps {
  onSelectMode: (category: Category) => void;
  dailyProblem: ChessProblem | null;
  onSolveDaily: () => void;
  dailySolved: boolean;
  onShowGuide?: () => void;
  onShowWcsc?: () => void;
  onShowThemes?: () => void;
  onStartRated?: (genre: RatedGenre, problemId?: number, fromCache?: boolean) => void;
  onStartReview?: () => void;
  reviewDueCount?: number;
  reviewTotalCount?: number;
  ratingsByGenre?: Record<RatedGenre, { rating: number; rd: number }>;
  onOpenMenu: () => void;
  hasMenuBadge?: boolean;
}

/* Dot-matrix marks, one per genre, after the site's own drawings: a target, two
   sides pulling the same way, a cage, a balance, an hourglass, a fairy's sparkle. */
const ICONS: Record<string, string[]> = {
  direct: ['...#####...', '..#.....#..', '.#..###..#.', '#..#...#..#', '#.#..#..#.#', '#.#.###.#.#', '#.#..#..#.#', '#..#...#..#', '.#..###..#.', '..#.....#..', '...#####...'],
  help: ['...........', '.......#...', '.......##..', '#########..', '.......##..', '.......#...', '.......#...', '.......##..', '#########..', '.......##..', '.......#...'],
  self: ['....###....', '...#...#...', '..#######..', '..#.#.#.#..', '..#.#.#.#..', '..#.#.#.#..', '..#.#.#.#..', '..#.#.#.#..', '..#######..', '.#########.', '...........'],
  study: ['.....#.....', '.#########.', '.#...#...#.', '#.#..#..#.#', '#.#..#..#.#', '###..#..###', '.....#.....', '.....#.....', '.....#.....', '...#####...', '...........'],
  retro: ['.#########.', '..#.....#..', '...#...#...', '....#.#....', '.....#.....', '....#.#....', '...#...#...', '..#.###.#..', '.#########.', '...........', '...........'],
  fairy: ['.....#.....', '.....#.....', '....###....', '..#######..', '....###....', '.....#.....', '.....#..#..', '........#..', '......#####', '........#..', '........#..'],
  event: ['.#########.', '##.#####.##', '#..#####..#', '.#.#####.#.', '...#####...', '....###....', '.....#.....', '....###....', '...#####...', '...........', '...........'],
  post: ['.....#.....', '.########..', '.#########.', '.########..', '.....#.....', '..########.', '.#########.', '..########.', '.....#.....', '.....#.....', '...#####...'],
  bulb: ['...#####...', '..#.....#..', '.#.......#.', '.#...#...#.', '.#..#.#..#.', '..#.#.#.#..', '...#.#.#...', '...#####...', '...#####...', '....###....', '...........'],
  book: ['...........', '.####.####.', '#....#....#', '#.##.#.##.#', '#....#....#', '#.##.#.##.#', '#....#....#', '#.##.#.##.#', '#....#....#', '.####.####.', '...........'],
  lens: ['..#####....', '.#.....#...', '#.......#..', '#.......#..', '#.......#..', '#.......#..', '.#.....#...', '..#####.#..', '.........#.', '..........#', '...........'],
  can: ['..#######..', '.#.......#.', '.#########.', '.#.......#.', '.#.#.#.#.#.', '.#.......#.', '.#.#.#.#.#.', '.#.......#.', '.#########.', '..#######..', '...........'],
  grid: ['###########', '#.#.#.#.#.#', '###########', '#.#.#.#.#.#', '###########', '#.#.#.#.#.#', '###########', '#.#.#.#.#.#', '###########', '#.#.#.#.#.#', '###########'],
};

function DotIcon({ name, on = '#a6e36b', off = 'rgba(166,227,107,0.12)' }: { name: string; on?: string; off?: string }) {
  const rows = ICONS[name];
  return (
    <span className="ha-dot-ico" aria-hidden="true">
      <svg viewBox="0 0 11 11">
        {rows.flatMap((row, y) => [...row].map((c, x) => (
          <circle key={`${x}-${y}`} cx={x + 0.5} cy={y + 0.5} r={0.36} fill={c === '#' ? on : off} />
        )))}
      </svg>
    </span>
  );
}

const RATED_POOLS: { genre: RatedGenre; name: string; sub: string; progressKey: string }[] = [
  { genre: 'direct', name: 'DIRECT', sub: 'White mates', progressKey: 'direct' },
  { genre: 'help', name: 'HELP', sub: 'Both sides help', progressKey: 'help' },
  { genre: 'self', name: 'SELF', sub: 'White gets mated', progressKey: 'self' },
];

const BOARD_ROWS: { category: Category; icon: string; code: string; name: string; does: string }[] = [
  { category: 'twomover', icon: 'direct', code: '#2', name: 'TWOMOVERS', does: 'White mates in 2' },
  { category: 'threemover', icon: 'direct', code: '#3', name: 'THREEMOVERS', does: 'White mates in 3' },
  { category: 'moremover', icon: 'direct', code: '#4+', name: 'MOREMOVERS', does: 'White mates in 4 or more' },
  { category: 'help2', icon: 'help', code: 'h#2', name: 'HELPMATES 2', does: 'Black moves first and helps White mate' },
  { category: 'help3', icon: 'help', code: 'h#3', name: 'HELPMATES 3', does: 'The same, one move longer' },
  { category: 'helpmore', icon: 'help', code: 'h#4+', name: 'HELPMATES 4+', does: 'The same, longer still' },
  { category: 'self', icon: 'self', code: 's#', name: 'SELFMATES', does: 'White forces Black to give mate' },
  { category: 'study', icon: 'study', code: '+ =', name: 'STUDIES', does: 'Win or draw, no move limit' },
  { category: 'retro', icon: 'retro', code: 'RETRO', name: 'RETROS', does: 'Work out what happened before' },
];

/* The black king says "checkmate me" — the side being mated. Same drawing as
   the current hero, coloured for this page. */
function BlackKing() {
  return (
    <svg viewBox="0 0 45 45" fill="none" stroke="#0d0d0b" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d="M22.5 11.6V6M20 8h5" strokeWidth="3.2" />
      <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#0d0d0b" />
      <path d="M12.5 37c5.5 3.5 14.5 3.5 20 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-2.5-7.5-12-10.5-16-4-3 6 6 10.5 6 10.5v7" fill="#0d0d0b" />
      <path d="M32 29.5s8.5-4 6-9.6C34.2 14 25 18 22.5 24.5l0 2.1 0-2.1C20 18 10.9 14 7 19.9c-2.5 5.6 4 9.6 4 9.6" stroke="#779952" strokeWidth="2.2" />
      <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" stroke="#779952" strokeWidth="2.2" />
      <path d="M12.5 30c5.5-3 14.5-3 20 0m-20 3.5c5.5-3 14.5-3 20 0m-20 3.5c5.5-3 14.5-3 20 0" stroke="#779952" strokeWidth="2.2" />
    </svg>
  );
}

function LedRating({ r }: { r?: { rating: number; rd: number } }) {
  const text = r ? `${r.rd > 200 ? '~' : ''}${Math.round(r.rating)}` : '~800';
  return (
    <span className="ha-led-num">
      <span className="off">{'8'.repeat(text.length)}</span>
      <span className="on">{text}</span>
    </span>
  );
}

export function HomeArcade({ onSelectMode, dailyProblem, onSolveDaily, dailySolved, onShowGuide, onShowWcsc, onShowThemes, onStartRated, onStartReview, reviewDueCount = 0, reviewTotalCount = 0, ratingsByGenre, onOpenMenu, hasMenuBadge }: HomeArcadeProps) {
  const slotRef = useRef<HTMLDivElement>(null);
  const [boardSize, setBoardSize] = useState(320);
  useEffect(() => {
    const el = slotRef.current;
    if (!el) return;
    const measure = () => setBoardSize(Math.floor(el.clientWidth) || 320);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [dailyProblem]);

  const [showMovedNotice, setShowMovedNotice] = useState(() => {
    try {
      if (localStorage.getItem('cp-moved-notice-seen') === '1') return false;
    } catch { return false; }
    return !handoffAnswered();
  });
  const dismissMovedNotice = () => {
    setShowMovedNotice(false);
    try { localStorage.setItem('cp-moved-notice-seen', '1'); } catch { /* ignore */ }
  };

  const startPool = (pool: typeof RATED_POOLS[number]) => {
    if (!onStartRated) return;
    try {
      const data = loadRatedProblemSlot<{ id: number }>(pool.genre, loadRatedDifficulty(pool.genre));
      if (data) {
        const prog = JSON.parse(localStorage.getItem('cp-progress') || '{}');
        const seen = prog[pool.progressKey]?.[String(data.id)];
        if (seen !== 'solved' && seen !== 'failed') {
          onStartRated(pool.genre, data.id, true);
          return;
        }
      }
    } catch { /* fall through to a fresh problem */ }
    onStartRated(pool.genre);
  };

  const pieces = pieceCountParts(dailyProblem?.fen ?? '');
  const today = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
  const n = dailyProblem?.moveCount ?? 2;
  const year = new Date().getFullYear();

  return (
    <div className="ha">
      <header className="ha-marquee">
        <div className="ha-wrap">
          <div className="ha-topbar">
            <span className="ha-addr">ARCADE.CHESSPROBLEM.ORG</span>
            <button type="button" className="ha-menu ha-px" onClick={onOpenMenu} aria-label="Menu">
              <svg viewBox="0 0 18 18" fill="currentColor"><rect x="2" y="3" width="14" height="2" /><rect x="2" y="8" width="14" height="2" /><rect x="2" y="13" width="14" height="2" /></svg>
              {hasMenuBadge && <span className="ha-badge" />}
            </button>
          </div>
          <h1 className="ha-wordmark"><span>CHESS</span><span>PROBLEM</span><span className="ha-hollow">ARCADE</span></h1>
          <div className="ha-speaker">
            <BlackKing />
            <div className="ha-bubble ha-px">Checkmate me.<br />No need to start with a check.</div>
          </div>
        </div>
      </header>

      {showMovedNotice && (
        <div className="ha-notice">
          <div className="ha-wrap">
            <p>
              The site is now arcade.chessproblem.org. Played on chess-problems.pages.dev? Your rating, history and bookmarks are still yours.{' '}
              <button type="button" onClick={() => { window.location.href = buildRequestUrl(); }}>Bring them over →</button>
            </p>
            <button type="button" className="ha-notice-x" onClick={dismissMovedNotice} aria-label="Dismiss">×</button>
          </div>
        </div>
      )}

      <main>
        <section className="ha-daily" aria-labelledby="ha-daily-h">
          <div className="ha-wrap">
            <button type="button" className="ha-board-frame ha-px" onClick={onSolveDaily} aria-label={`Solve today's mate in ${n}`}>
              <div ref={slotRef} className="ha-board-slot">
                {dailyProblem ? (
                  <Chessboard
                    position={dailyProblem.fen}
                    boardWidth={boardSize}
                    arePiecesDraggable={false}
                    animationDuration={0}
                    customBoardStyle={{ borderRadius: '0' }}
                    customDarkSquareStyle={{ backgroundColor: 'var(--board-d)' }}
                    customLightSquareStyle={{ backgroundColor: 'var(--board-l)' }}
                  />
                ) : <div className="ha-skeleton" />}
              </div>
            </button>
            <div className="ha-daily-info">
              <div className="ha-label-row">
                <span className="ha-tag">TODAY'S PROBLEM</span>
                <span>{today}{dailyProblem ? ` · D${dailyProblem.id}` : ''}</span>
              </div>
              <h2 className="ha-giant" id="ha-daily-h">{dailyProblem?.stipulation ?? '#2'}</h2>
              <div>
                <span className="ha-what">MATE IN {n}</span>
                {dailyProblem && <span className="ha-pieces">WHITE {pieces.white} + BLACK {pieces.black}</span>}
                <p>White moves first and mates in {n} moves, whatever Black replies.</p>
              </div>
              <button type="button" className="ha-solve ha-px" onClick={onSolveDaily}>
                {dailySolved ? 'SOLVED ✓' : 'SOLVE'} <span aria-hidden="true">▶</span>
              </button>
            </div>
          </div>
        </section>

        {onStartRated && (
          <section className="ha-dark ha-scores" aria-labelledby="ha-scores-h">
            <div className="ha-wrap">
              <div className="ha-head"><h2 id="ha-scores-h">YOUR RATING</h2><span className="ha-hint">Rated play · new players start at 800</span></div>
              <div className="ha-score-grid">
                {RATED_POOLS.map(pool => (
                  <button key={pool.genre} type="button" className="ha-score" onClick={() => startPool(pool)}>
                    <span className="ha-score-name">{pool.name}</span>
                    <LedRating r={ratingsByGenre?.[pool.genre]} />
                    <span className="ha-score-sub">{pool.sub}</span>
                  </button>
                ))}
              </div>
              {reviewTotalCount > 0 && (
                <button type="button" className="ha-review" onClick={onStartReview} disabled={reviewDueCount === 0}>
                  <span>REVIEW · PROBLEMS YOU MISSED COME BACK</span>
                  {reviewDueCount > 0 ? <span className="n">{reviewDueCount}</span> : <span>▶</span>}
                </button>
              )}
            </div>
          </section>
        )}

        <section className="ha-dark ha-deps" aria-labelledby="ha-deps-h">
          <div className="ha-wrap">
            <div className="ha-head"><h2 id="ha-deps-h">ALL PROBLEMS</h2><span className="ha-hint">Pick a line and board</span></div>
            <div className="ha-panel ha-px">
              {onShowWcsc && (
                <button type="button" className="ha-dep-row special" onClick={onShowWcsc}>
                  <DotIcon name="event" />
                  <span className="ha-dep-code"><span>EVENT</span></span>
                  <span className="ha-dep-text"><span className="ha-dep-name">WCSC 2026</span><span className="ha-dep-does">The world championship set, round by round</span></span>
                  <span className="ha-dep-go">▶</span>
                </button>
              )}
              {BOARD_ROWS.map(row => (
                <button key={row.category} type="button" className="ha-dep-row" onClick={() => onSelectMode(row.category)}>
                  <DotIcon name={row.icon} />
                  <span className="ha-dep-code">{row.code}</span>
                  <span className="ha-dep-text"><span className="ha-dep-name">{row.name}</span><span className="ha-dep-does">{row.does}</span></span>
                  <span className="ha-dep-go">▶</span>
                </button>
              ))}
              <a className="ha-dep-row" href="https://fairy.chessproblem.org" target="_blank" rel="noopener noreferrer">
                <DotIcon name="fairy" />
                <span className="ha-dep-code">FAIRY</span>
                <span className="ha-dep-text"><span className="ha-dep-name">FAIRY</span><span className="ha-dep-does">New pieces and new rules, on a sister site</span></span>
                <span className="ha-dep-go">↗</span>
              </a>
            </div>
          </div>
        </section>

        <section className="ha-guide" aria-labelledby="ha-guide-h">
          <div className="ha-wrap">
            <div className="ha-eyebrow" id="ha-guide-h">NEW TO PROBLEMS?</div>
            {onShowGuide && (
              <button type="button" className="ha-big-link" onClick={onShowGuide}>
                <span className="t"><DotIcon name="post" on="#0d0d0b" off="rgba(13,13,11,0.14)" />HOW TO SOLVE ▶</span>
                <span className="s">What #2, h#2 and s#2 ask, in plain words</span>
              </button>
            )}
            {onShowThemes && (
              <button type="button" className="ha-big-link" onClick={onShowThemes}>
                <span className="t"><DotIcon name="bulb" on="#0d0d0b" off="rgba(13,13,11,0.14)" />THEMES ▶</span>
                <span className="s">Battery, zugzwang, Grimshaw and other tricks, with boards</span>
              </button>
            )}
            <a className="ha-big-link" href="https://www.amazon.com/dp/B0GV27N3RM" target="_blank" rel="noopener noreferrer">
              <span className="t"><DotIcon name="book" on="#0d0d0b" off="rgba(13,13,11,0.14)" />GO DEEPER ↗</span>
              <span className="s">The beginner's guide, on Kindle</span>
            </a>
            <a className="ha-big-link" href="https://www.amazon.co.jp/dp/B0GV2B3FQD" target="_blank" rel="noopener noreferrer">
              <span className="t"><DotIcon name="book" on="#0d0d0b" off="rgba(13,13,11,0.14)" />さらに詳しく ↗</span>
              <span className="s">日本語版（Kindle）</span>
            </a>
          </div>
        </section>

        <section className="ha-composers" aria-labelledby="ha-comp-h">
          <div className="ha-wrap">
            <h2 id="ha-comp-h">FOR COMPOSERS</h2>
            <div className="ha-small-links">
              <a className="ha-small-link" href="https://similar.chessproblem.org" target="_blank" rel="noopener noreferrer">
                <span><DotIcon name="lens" on="#0d0d0b" off="rgba(13,13,11,0.1)" />Similar problems ↗</span><span>Check a new problem against the database</span>
              </a>
              <a className="ha-small-link" href="https://popeye.chessproblem.org" target="_blank" rel="noopener noreferrer">
                <span><DotIcon name="can" on="#0d0d0b" off="rgba(13,13,11,0.1)" />Popeye online ↗</span><span>Solve a problem with Popeye in the browser</span>
              </a>
              <a className="ha-small-link" href="/make/">
                <span><DotIcon name="grid" on="#0d0d0b" off="rgba(13,13,11,0.1)" />Make a diagram</span><span>Set up a position and embed it</span>
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="ha-dark ha-footer">
        <div className="ha-wrap">
          <span>© {year > 2026 ? `2026–${year}` : '2026'} Ushiyutvj · Problems from <a href="https://www.yacpdb.org" target="_blank" rel="noopener noreferrer">YACPDB</a></span>
          <nav>
            <a href="/about">About</a>
            <a href="https://ushiyutvj.chessproblem.org" target="_blank" rel="noopener noreferrer">Made by Ushiyutvj</a>
            <a href="/licenses">Licences</a>
            <a href="/about#privacy">Privacy</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
