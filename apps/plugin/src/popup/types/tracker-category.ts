import type { TrackerCategory } from '@trackshield/shared-types'
import type { Severity } from './severity.js'

export const CATEGORY_COLOR: Record<TrackerCategory, string> = {
  advertising: '#FFB020',
  analytics: '#3B9EFF',
  social: '#FF5FA8',
  fingerprinting: '#FF3B5C',
  other: '#8B90A8',
}

export const CATEGORY_SEVERITY: Record<TrackerCategory, Severity> = {
  advertising: 'warn',
  analytics: 'info',
  social: 'info',
  fingerprinting: 'fingerprint',
  other: 'info',
}
