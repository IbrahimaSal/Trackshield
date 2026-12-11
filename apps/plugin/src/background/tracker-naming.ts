import type { PiiDetection, TrackerCategory, TrackerMatch } from '@trackshield/shared-types'
import { siteOf } from '../shared/same-site.js'
import { KNOWN_TRACKERS, type KnownTracker } from './known-trackers.js'

/** Cherche l'entrée la plus précise : un chemin avant son domaine, un sous-domaine avant son parent. */
export function findKnownTracker(url: string): KnownTracker | undefined {
  const { hostname, pathname } = new URL(url)
  const labels = hostname.split('.')

  for (let i = 0; i < labels.length - 1; i++) {
    const domain = labels.slice(i).join('.')
    const withPath = Object.keys(KNOWN_TRACKERS).find((key) => {
      if (!key.startsWith(`${domain}/`)) return false
      const path = key.slice(domain.length)
      // Segment entier : /tr ne doit pas reconnaître /trending
      return pathname === path || pathname.startsWith(`${path}/`)
    })
    const known = KNOWN_TRACKERS[withPath ?? domain]
    if (known) return known
  }
  return undefined
}

/** Le référentiel l'emporte sur la catégorie des listes, moins précise. */
export function nameTracker(tracker: TrackerMatch, url: string): TrackerMatch {
  const known = findKnownTracker(url)
  if (!known) return { ...tracker, displayName: tracker.domain }
  return {
    ...tracker,
    category: known.category,
    displayName: known.displayName,
    trackerDescription: known.description,
  }
}

/** L'entreprise derrière un destinataire. Quand on ne la connaît pas, son nom de domaine en tient lieu. */
export function recipientCompany({ destination, destinationName }: PiiDetection): string {
  if (!destinationName) return siteOf(destination)
  const known = Object.values(KNOWN_TRACKERS).find((tracker) => tracker.displayName === destinationName)
  return known?.company ?? destinationName
}

export function nameDestination(
  pii: PiiDetection,
  url: string,
  listCategory: TrackerCategory | undefined,
): PiiDetection {
  const known = findKnownTracker(url)
  return {
    ...pii,
    ...(known && { destinationName: known.displayName }),
    destinationCategory: known?.category ?? listCategory ?? 'other',
  }
}
