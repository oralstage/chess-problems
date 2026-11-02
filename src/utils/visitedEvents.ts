/* The event page opened last, so the list can grey it out the way a visited
   link is: with dozens of tournaments a year, coming back to the list loses
   "which one was I looking at". Only the last one, and only while the site
   is open (the user's call) -- not a record of everything ever opened. */
const last = new Map<'event', string>();

export function lastEventOpened(): string | undefined {
  return last.get('event');
}

export function markEventVisited(slug: string): void {
  last.set('event', slug);
}
