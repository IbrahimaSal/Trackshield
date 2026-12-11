import type { TrackerCategory } from '@trackshield/shared-types'

/** Nom des catégories tel qu'il est affiché, dans le popup comme dans les notifications. */
export const CATEGORY_LABEL: Record<TrackerCategory, string> = {
  advertising: 'Publicité',
  analytics: 'Analytics',
  social: 'Réseaux sociaux',
  fingerprinting: 'Fingerprinting',
  other: 'Autre',
}
