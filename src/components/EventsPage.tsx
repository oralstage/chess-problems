import { useEffect, useRef, useState } from 'react';
import { EVENTS, EVENT_KIND_LABEL, eventProblemCount, eventRatingRange, formatRatingRange, type EventDef, type EventKind } from '../data/events';
import { DotIcon } from './DotIcon';
import { lastEventOpened } from '../utils/visitedEvents';

interface EventsPageProps {
  onOpenEvent: (event: EventDef) => void;
  onClose: () => void;
}

/* The filter the reader last chose, kept while the page is closed and
   reopened (a problem opened from an event comes back here through it). */
const saved: { kind: EventKind | 'all' } = { kind: 'all' };
/* Where the reader was in the list. Opening an event closes the list, so the
   position lives outside it and is put back when "All events" brings the
   list back -- otherwise every return lands at the top. */
const savedScroll = new Map<'list', number>();

const KINDS: (EventKind | 'all')[] = ['all', 'world', 'european', 'isc', 'national'];

/* One colour per kind, the same on the filter, the badge and the card's
   edge, so the kind is read before the title. The world championship is the
   ink black of the rest of the page, the ISC the board's green. */
const KIND_COLOR: Record<EventKind, { bg: string; fg: string }> = {
  world: { bg: '#171d10', fg: '#ffffff' },
  european: { bg: '#2f5fb3', fg: '#ffffff' },
  isc: { bg: '#779952', fg: '#ffffff' },
  national: { bg: '#d8d3bd', fg: '#171d10' },
};

/* The event opened last: its row or card on a grey ground, the text as it is. */
const SEEN_BG = '#dedad0';

const solvable = (e: EventDef) =>
  e.sections.flatMap(s => s.rounds).flatMap(r => r.problems).filter(p => p.yacpdbId !== null || p.solve).length;

function KindBadge({ kind }: { kind: EventKind }) {
  const c = KIND_COLOR[kind];
  return (
    <span className="inline-block px-1.5 py-0.5 text-xs font-bold leading-none" style={{ background: c.bg, color: c.fg }}>
      {EVENT_KIND_LABEL[kind]}
    </span>
  );
}

/* Every solving event the site has a set for, under a heading per year. The
   championships everyone knows (world, European, the ISC) come first as full
   cards with their colour down the edge; the national tournaments of the
   World Solving Cup, dozens a year, follow as one compact list. The home
   page shows one event; the rest live here. */
export function EventsPage({ onOpenEvent, onClose }: EventsPageProps) {
  const [kind, setKind] = useState<EventKind | 'all'>(saved.kind);
  useEffect(() => { saved.kind = kind; }, [kind]);
  const scrollRef = useRef<HTMLDivElement>(null);
  // Read when the list opens: the event page marks itself, and the list is
  // built afresh when "All events" brings it back.
  const [lastOpened] = useState(lastEventOpened);
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = savedScroll.get('list') ?? 0;
  }, []);
  const shown = EVENTS.filter(e => kind === 'all' || e.kind === kind);
  const years = [...new Set(shown.map(e => e.date.slice(0, 4)))];

  return (
    <div className="nb-ground fixed inset-0 z-50 flex flex-col overflow-hidden">
      <div className="flex-1 flex flex-col max-w-2xl mx-auto w-full min-h-0">
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-[var(--ink)] shrink-0">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Events</h2>
            <div className="text-xs font-semibold text-[var(--muted)]">Solving contests, problem by problem</div>
          </div>
          <button onClick={onClose} className="nb-disc" aria-label="Close">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div ref={scrollRef} onScroll={e => { savedScroll.set('list', e.currentTarget.scrollTop); }}
          className="flex-1 overflow-y-auto px-4 pb-8">
          <p className="text-[15px] text-[var(--ink)] mt-3 mb-3">
            The exact sets from real solving events, to solve round by round against the clock.
          </p>
          <div className="flex flex-wrap gap-1.5 mb-1">
            {KINDS.map(k => {
              const n = k === 'all' ? EVENTS.length : EVENTS.filter(e => e.kind === k).length;
              if (n === 0) return null;
              const c = k === 'all' ? null : KIND_COLOR[k];
              return (
                <button key={k} type="button" onClick={() => setKind(k)}
                  className={`nb-chip px-2.5 py-1 text-sm inline-flex items-center gap-1.5 ${kind === k ? 'nb-btn-key' : ''}`}>
                  {c && <span className="inline-block w-2.5 h-2.5" style={{ background: c.bg, outline: '1px solid #171d10' }} />}
                  {k === 'all' ? 'All' : EVENT_KIND_LABEL[k]} <span className="opacity-70">{n}</span>
                </button>
              );
            })}
          </div>
          {years.map(year => {
            const inYear = shown.filter(e => e.date.startsWith(year));
            const major = inYear.filter(e => e.kind !== 'national');
            const national = inYear.filter(e => e.kind === 'national');
            return (
              <section key={year}>
                <h3 className="font-bold text-xl text-[var(--ink)] mt-5 mb-2">{year}</h3>
                {major.length > 0 && (
                  <div className="flex flex-col gap-3">
                    {major.map(e => {
                      const seen = e.slug === lastOpened;
                      const n = eventProblemCount(e);
                      const held = solvable(e);
                      const range = eventRatingRange(e);
                      return (
                        <button key={e.slug} type="button" onClick={() => onOpenEvent(e)}
                          className="nb-tile nb-shadow-room-sm w-full p-3 flex items-center gap-3 text-left"
                          style={{ borderLeft: `8px solid ${KIND_COLOR[e.kind].bg}`, ...(seen ? { background: SEEN_BG } : {}) }}>
                          <DotIcon name="event" on="currentColor" off="transparent" size={28} />
                          <span className="flex-1 min-w-0">
                            <KindBadge kind={e.kind} />
                            <span className="block font-bold text-lg text-[var(--ink)] mt-1">{e.title}</span>
                            <span className="block text-sm text-[var(--muted)]">{e.country ? `${e.country} · ` : ''}{e.subtitle}</span>
                            <span className="block text-sm text-[var(--ink)] mt-1">
                              {e.sections.length > 1 ? `${e.sections.length} categories · ` : ''}{n} problems{held < n ? ` (${held} solvable here)` : ''}
                            </span>
                            {range && (
                              <span className="block text-sm font-bold text-[var(--ink)]">
                                Rated about {formatRatingRange(range)}{range[0] !== range[1] ? (e.sections.length > 1 ? ' by category' : ' by round') : ''}
                              </span>
                            )}
                          </span>
                          <span className="nb-chip px-2 py-1 text-sm shrink-0">OPEN ▶</span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {national.length > 0 && (
                  <>
                    <div className="text-sm font-bold text-[var(--muted)] mt-4 mb-1">
                      National tournaments of the World Solving Cup
                    </div>
                    <div className="border-2 border-[var(--ink)] bg-[var(--surface)]">
                      {national.map((e, i) => {
                        const seen = e.slug === lastOpened;
                        const n = eventProblemCount(e);
                        const held = solvable(e);
                        const range = eventRatingRange(e);
                        return (
                          <button key={e.slug} type="button" onClick={() => onOpenEvent(e)}
                            className={`w-full px-3 py-2 flex items-center gap-2 text-left hover:bg-[var(--surface-2)] ${i > 0 ? 'border-t border-dashed border-[var(--ink)]' : ''}`}
                            style={seen ? { background: SEEN_BG } : undefined}>
                            <span className="font-bold text-[var(--ink)] w-28 shrink-0 truncate">{e.country}</span>
                            <span className="flex-1 min-w-0">
                              <span className="block text-sm text-[var(--ink)] truncate">{e.title}</span>
                              <span className="block text-xs text-[var(--muted)]">{e.subtitle}</span>
                            </span>
                            <span className="shrink-0 text-right">
                              {range && <span className="block text-xs font-bold text-[var(--ink)]">{formatRatingRange(range)}</span>}
                              <span className={`block text-xs ${held < n / 2 ? 'text-[var(--muted)]' : 'text-[var(--ink)]'}`}>{held}/{n} here</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
