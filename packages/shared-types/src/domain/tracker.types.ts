export type TrackerCategory =
  | 'advertising'
  | 'analytics'
  | 'social'
  | 'fingerprinting'
  | 'other'

export interface TrackerMatch {
  domain: string
  category: TrackerCategory
  company: string
  requestCount: number
  /** Nom commercial, ou domaine brut si le tracker est absent du référentiel */
  displayName?: string
  /** Rôle du tracker en une phrase, absent s'il n'est pas dans le référentiel */
  trackerDescription?: string
}
