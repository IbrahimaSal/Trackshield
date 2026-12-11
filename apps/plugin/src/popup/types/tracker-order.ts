import type { TrackerMatch } from '@trackshield/shared-types'

/** Les trackers reconnus d'abord : une adresse brute ne dit rien à qui la lit. */
export function namedFirst(trackers: TrackerMatch[]): TrackerMatch[] {
  const rank = (tracker: TrackerMatch): number => (tracker.trackerDescription ? 0 : 1)
  return [...trackers].sort((a, b) => rank(a) - rank(b))
}
