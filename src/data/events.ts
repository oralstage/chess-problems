/** Solving events: the exact problem sets of real contests, round by round.
 *
 * One page per event (EventPage), one list of them all (EventsPage), and one
 * card on the home page for the event worth practising for right now
 * (HOME_EVENT). To add an event: write its data file next to wcsc2026.ts /
 * isc2026.ts, export an EventDef, and put it in EVENTS. Routes are
 * `#/<slug>`; the list lives at `#/events`.
 */
export interface EventProblem {
  no: number;
  author: string;
  source: string;
  stipulation: string;
  /** null = YACPDB does not hold it (or not under a diagram we could confirm). */
  yacpdbId: number | null;
  /** Shown under the diagram instead of the stock "Not in YACPDB yet". */
  note?: string;
  /** A problem YACPDB lacks, given in full: it opens on the /solve page. */
  solve?: { fen: string; stip: string; sol: string; author: string; source: string; year: number };
}

export function solveUrl(p: NonNullable<EventProblem['solve']>): string {
  const q = new URLSearchParams();
  q.set('fen', p.fen); q.set('stip', p.stip); q.set('sol', p.sol);
  q.set('author', p.author); q.set('source', p.source); q.set('year', String(p.year));
  // `/solve/` with the slash: the dev server serves the page only there, and
  // Pages would 308 the bare `/solve` to it anyway (the query survives).
  return `/solve/?${q.toString()}`;
}

export interface EventRound {
  round: number;
  title: string;
  minutes: number;
  /** How hard the round is in this site's ratings, under its heading. */
  level?: string;
  problems: EventProblem[];
}

/** A block of rounds with its own heading: the ISC's three categories.
    An event with a single block leaves `title` out. */
export interface EventSection {
  title?: string;
  intro?: string;
  /** How hard the set is in this site's ratings, for the folded heading. */
  level?: string;
  rounds: EventRound[];
}

/** What sort of contest, for the filter on the list of events. */
export type EventKind = 'world' | 'european' | 'isc' | 'national';

export const EVENT_KIND_LABEL: Record<EventKind, string> = {
  world: 'World', european: 'European', isc: 'ISC', national: 'National',
};

export interface EventDef {
  slug: string;
  title: string;
  subtitle: string;
  /** ISO date of the event, for ordering the list (newest first). */
  date: string;
  kind: EventKind;
  /** Where a national event is held; left out for the world-wide ones. */
  country?: string;
  /** The paragraphs at the top of the event page. */
  intro: string[];
  /** The official page, linked under the intro. */
  link?: { label: string; href: string };
  /** Further links beside it: a tournament's problem and solution sheets. */
  links?: { label: string; href: string }[];
  sections: EventSection[];
  /** The home page card: name and the line under it. */
  homeName: string;
  homeDoes: string;
}

import { WCSC_2026_EVENT } from './wcsc2026';
import { ISC_2026_EVENT } from './isc2026';
import { WSC_EVENTS } from './wscEvents';

export const EVENTS: EventDef[] = [WCSC_2026_EVENT, ISC_2026_EVENT, ...WSC_EVENTS]
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

/** The one event the home page points at. */
export const HOME_EVENT: EventDef = ISC_2026_EVENT;

export const eventBySlug = (slug: string): EventDef | undefined => EVENTS.find(e => e.slug === slug);

/** The easiest and the hardest round (or category) as this site rates them,
    read from their "rated about N" lines; null when none carries one. */
export function eventRatingRange(e: EventDef): [number, number] | null {
  const levels = e.sections.flatMap(s => [s.level, ...s.rounds.map(r => r.level)])
    .map(l => l?.match(/about ([\d,]+)/)?.[1]).filter((x): x is string => !!x).map(x => +x.replace(/,/g, ''));
  return levels.length ? [Math.min(...levels), Math.max(...levels)] : null;
}

export const formatRatingRange = ([lo, hi]: [number, number]): string =>
  lo === hi ? lo.toLocaleString('en-US') : `${lo.toLocaleString('en-US')}–${hi.toLocaleString('en-US')}`;

export const eventProblemCount = (e: EventDef): number =>
  e.sections.reduce((n, s) => n + s.rounds.reduce((m, r) => m + r.problems.length, 0), 0);
