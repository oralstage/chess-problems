import { useEffect, useReducer, useRef, useState } from 'react';
import { ThemedChessboard as Chessboard } from './ThemedChessboard';
import { fetchProblemBatch } from '../services/api';
import { solveUrl, type EventDef } from '../data/events';
import { pieceCountParts } from '../utils/pieceCount';

/* Same shape as the bookmarks list: one batch request fills a module-level
   FEN cache that survives the page being closed and reopened. */
const fenCache = new Map<number, string>();

/* Where the reader was, per event. The page unmounts when a problem is
   opened, so the scroll position lives outside it and is restored on the way
   back — "Back to event" should land on the round being browsed, not the top. */
const savedScrollTop = new Map<string, number>();

interface EventPageProps {
  event: EventDef;
  onSelectProblem: (id: number) => void;
  onClose: () => void;
}

export function EventPage({ event, onSelectProblem, onClose }: EventPageProps) {
  const [, forceUpdate] = useReducer(x => x + 1, 0);
  const scrollRef = useRef<HTMLDivElement>(null);

  /* Three diagrams across, as the sheet prints them — two on a phone, where a
     third would leave each board too small to read. The board takes a pixel
     width, so it is measured off the column rather than left to CSS. */
  const [viewportWidth, setViewportWidth] = useState(window.innerWidth);
  useEffect(() => {
    const onResize = () => setViewportWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const columns = viewportWidth < 640 ? 2 : 3;
  const contentWidth = Math.min(viewportWidth, 672) - 32;
  const boardSize = Math.floor((contentWidth - 8 * (columns - 1) - 16 * columns) / columns);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = savedScrollTop.get(event.slug) ?? 0;
  }, [event.slug]);

  useEffect(() => {
    const missing = event.sections.flatMap(s => s.rounds).flatMap(r => r.problems)
      .filter(p => p.yacpdbId !== null && !fenCache.has(p.yacpdbId))
      .map(p => p.yacpdbId as number);
    if (missing.length === 0) return;
    let cancelled = false;
    (async () => {
      try {
        const results = await fetchProblemBatch(missing);
        if (cancelled) return;
        for (const meta of results) fenCache.set(meta.id, meta.fen);
      } catch { /* thumbnails stay as placeholders */ }
      if (!cancelled) forceUpdate();
    })();
    return () => { cancelled = true; };
  }, [event]);

  const manySections = event.sections.length > 1;

  return (
    <div className="nb-ground fixed inset-0 z-50 flex flex-col overflow-hidden">
      <div className="flex-1 flex flex-col max-w-2xl mx-auto w-full min-h-0">
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-[var(--ink)] shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">{event.title}</h2>
            <div className="text-xs font-semibold text-[var(--muted)]">{event.subtitle}</div>
          </div>
          <button onClick={onClose} className="nb-disc" aria-label="Close">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div
          ref={scrollRef}
          onScroll={e => { savedScrollTop.set(event.slug, e.currentTarget.scrollTop); }}
          className="flex-1 overflow-y-auto px-4 pb-8"
        >
          {event.intro.map((text, i) => (
            <p key={i} className={i === 0 ? 'text-[15px] text-[var(--ink)] mt-3 mb-1' : 'text-sm text-[var(--ink)] mb-2'}>{text}</p>
          ))}
          {event.link && (
            <p className="text-sm mb-2">
              <a href={event.link.href} target="_blank" rel="noopener noreferrer"
                className="font-bold underline decoration-[var(--board-d)] decoration-2 underline-offset-2 text-[var(--ink)]">{event.link.label} ↗</a>
            </p>
          )}

          {/* Several sections (the ISC's categories) fold, so the reader sees at
              a glance how many there are and opens the one they would enter. */}
          {event.sections.map((section, si) => manySections ? (
            <details key={si} className="nb-plate ev-fold mt-3">
              {/* Who the category is for sits in the folded heading, so the
                  reader picks the one to open without opening them all. */}
              <summary className="cursor-pointer px-3 py-2 list-none">
                <span className="block font-bold text-xl text-gray-900 dark:text-white"><span className="ev-caret" aria-hidden="true" />{section.title}</span>
                {section.intro && <span className="block text-[15px] text-[var(--ink)] mt-0.5">{section.intro}</span>}
                <span className="block text-sm text-[var(--muted)] mt-0.5">
                  {section.rounds.reduce((n, r) => n + r.problems.length, 0)} problems · {section.rounds.length === 1 ? 'one round' : `${section.rounds.length} rounds`} of {section.rounds[0].minutes / 60} hours
                </span>
              </summary>
              <div className="px-3 pb-3">
                {renderRounds(section.rounds)}
              </div>
            </details>
          ) : (
            <div key={si}>
              {renderRounds(section.rounds)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  function renderRounds(rounds: EventDef['sections'][number]['rounds']) {
    return (
      <>
        {rounds.map(round => (
                <div key={round.round} className="mt-4">
                  <div className="flex items-baseline gap-2 mb-2">
                    <h4 className="font-bold text-lg text-gray-900 dark:text-white">
                      {round.title.startsWith('Round') ? round.title : `Round ${round.round} — ${round.title}`}
                    </h4>
                    <span className="nb-chip px-2 py-0.5 text-sm font-mono shrink-0">{round.minutes} min</span>
                  </div>
                  {/* The sheet's own arrangement: diagrams across the page, and under
                      each one the number, the stipulation and the piece count. Nothing
                      else — the composers and sources are printed on the solutions
                      handed out after the round, and this page is for solving the set,
                      not reading about it. The credits stay in the data file and arrive
                      when a problem is decided, like everywhere else on the site. */}
                  <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
                    {round.problems.map(p => {
                      const fen = p.solve ? p.solve.fen : p.yacpdbId !== null ? fenCache.get(p.yacpdbId) : undefined;
                      const tileClass = 'nb-tile nb-shadow-room-sm w-full p-2 flex flex-col items-center gap-1 disabled:opacity-50';
                      const body = (
                        <>
                          <span className="text-sm font-bold text-[var(--ink)]">{p.no}.</span>
                          <div className="rounded-[6px] overflow-hidden border-2 border-[var(--ink)]" style={{ width: boardSize, height: boardSize }}>
                            {fen ? (
                              <Chessboard position={fen} boardWidth={boardSize} arePiecesDraggable={false} animationDuration={0}
                                customBoardStyle={{ borderRadius: '0' }} />
                            ) : (
                              <div className="w-full h-full bg-[var(--surface-2)] flex items-center justify-center">
                                <span className="text-3xl text-gray-300 dark:text-gray-600">♚</span>
                              </div>
                            )}
                          </div>
                          <div className="flex w-full items-baseline justify-between text-sm" style={{ maxWidth: boardSize }}>
                            <span className="font-bold text-[var(--ink)]">{p.stipulation}</span>
                            {fen && (
                              <span className="text-[var(--muted)]">{pieceCountParts(fen).white} + {pieceCountParts(fen).black}</span>
                            )}
                          </div>
                          {(p.note || (p.yacpdbId === null && !p.solve)) && (
                            <div className="text-xs text-gray-600 dark:text-gray-300 text-center leading-tight">{p.note ?? 'Not in YACPDB yet'}</div>
                          )}
                          {p.solve && (
                            <div className="text-xs text-gray-600 dark:text-gray-300 text-center leading-tight">Opens on its own page ↗</div>
                          )}
                        </>
                      );
                      /* A problem YACPDB lacks is a link to /solve, a page of its
                         own (no rating, no history), in a new tab so the set stays. */
                      return p.solve ? (
                        <a key={p.no} href={solveUrl(p.solve)} target="_blank" rel="noopener noreferrer" className={tileClass}>{body}</a>
                      ) : (
                        <button
                          key={p.no}
                          onClick={() => { if (p.yacpdbId !== null) onSelectProblem(p.yacpdbId); }}
                          disabled={p.yacpdbId === null}
                          className={tileClass}
                        >{body}</button>
                      );
                    })}
                  </div>
                </div>
              ))}
      </>
    );
  }
}
