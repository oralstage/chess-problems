import { EVENTS, eventProblemCount, type EventDef } from '../data/events';
import { DotIcon } from './DotIcon';

interface EventsPageProps {
  onOpenEvent: (event: EventDef) => void;
  onClose: () => void;
}

/* Every solving event the site has a set for, newest first. The home page
   shows one of them; the rest live here, so the home does not grow a card
   per contest. */
export function EventsPage({ onOpenEvent, onClose }: EventsPageProps) {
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
          <div className="flex flex-col gap-3">
            {EVENTS.map(e => {
              const n = eventProblemCount(e);
              const held = e.sections.flatMap(s => s.rounds).flatMap(r => r.problems).filter(p => p.yacpdbId !== null || p.solve).length;
              return (
                <button key={e.slug} type="button" onClick={() => onOpenEvent(e)}
                  className="nb-tile nb-shadow-room-sm w-full p-3 flex items-center gap-3 text-left">
                  <DotIcon name="event" on="currentColor" off="transparent" size={28} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-bold text-lg text-[var(--ink)]">{e.title}</span>
                    <span className="block text-sm text-[var(--muted)]">{e.subtitle}</span>
                    <span className="block text-sm text-[var(--ink)] mt-1">
                      {e.sections.length > 1 ? `${e.sections.length} categories · ` : ''}{n} problems{held < n ? ` (${held} solvable here)` : ''}
                    </span>
                  </span>
                  <span className="nb-chip px-2 py-1 text-sm shrink-0">OPEN ▶</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
