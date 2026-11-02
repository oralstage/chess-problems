import { useEffect, useState } from 'react';
import { EVENTS, EVENT_KIND_LABEL, eventProblemCount, type EventDef, type EventKind } from '../data/events';
import { DotIcon } from './DotIcon';

interface EventsPageProps {
  onOpenEvent: (event: EventDef) => void;
  onClose: () => void;
}

/* The filter the reader last chose, kept while the page is closed and
   reopened (a problem opened from an event comes back here through it). */
const saved: { kind: EventKind | 'all' } = { kind: 'all' };

const KINDS: (EventKind | 'all')[] = ['all', 'world', 'european', 'isc', 'national'];

/* Every solving event the site has a set for, newest first, under a heading
   per year. The home page shows one of them; the rest live here, so the home
   does not grow a card per contest. With the World Solving Cup tournaments
   there are dozens a year, so the kinds can be picked out. */
export function EventsPage({ onOpenEvent, onClose }: EventsPageProps) {
  const [kind, setKind] = useState<EventKind | 'all'>(saved.kind);
  useEffect(() => { saved.kind = kind; }, [kind]);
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

        <div className="flex-1 overflow-y-auto px-4 pb-8">
          <p className="text-[15px] text-[var(--ink)] mt-3 mb-3">
            The exact sets from real solving events, to solve round by round against the clock.
          </p>
          <div className="flex flex-wrap gap-1.5 mb-1">
            {KINDS.map(k => {
              const n = k === 'all' ? EVENTS.length : EVENTS.filter(e => e.kind === k).length;
              if (n === 0) return null;
              return (
                <button key={k} type="button" onClick={() => setKind(k)}
                  className={`nb-chip px-2.5 py-1 text-sm ${kind === k ? 'nb-btn-key' : ''}`}>
                  {k === 'all' ? 'All' : EVENT_KIND_LABEL[k]} <span className="opacity-70">{n}</span>
                </button>
              );
            })}
          </div>
          {years.map(year => (
            <section key={year}>
              <h3 className="font-bold text-xl text-[var(--ink)] mt-5 mb-2">{year}</h3>
              <div className="flex flex-col gap-3">
                {shown.filter(e => e.date.startsWith(year)).map(e => {
                  const n = eventProblemCount(e);
                  const held = e.sections.flatMap(s => s.rounds).flatMap(r => r.problems).filter(p => p.yacpdbId !== null || p.solve).length;
                  return (
                    <button key={e.slug} type="button" onClick={() => onOpenEvent(e)}
                      className="nb-tile nb-shadow-room-sm w-full p-3 flex items-center gap-3 text-left">
                      <DotIcon name="event" on="currentColor" off="transparent" size={28} />
                      <span className="flex-1 min-w-0">
                        <span className="block font-bold text-lg text-[var(--ink)]">{e.title}</span>
                        <span className="block text-sm text-[var(--muted)]">{e.country ? `${e.country} · ` : ''}{e.subtitle}</span>
                        <span className="block text-sm text-[var(--ink)] mt-1">
                          {EVENT_KIND_LABEL[e.kind]} · {e.sections.length > 1 ? `${e.sections.length} categories · ` : ''}{n} problems{held < n ? ` (${held} solvable here)` : ''}
                        </span>
                      </span>
                      <span className="nb-chip px-2 py-1 text-sm shrink-0">OPEN ▶</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
