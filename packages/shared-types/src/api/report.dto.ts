import type { PiiType } from '../domain/pii.types.js'
import type { RgpdGrade } from '../domain/rgpd-score.types.js'
import type { TrackerMatch } from '../domain/tracker.types.js'

// POST /report de l'analyseur FastAPI : miroir de apps/analyzer/src/api/schemas.py,
// vérifié des deux côtés avec contracts/report.json.

export type ReportTracker = Pick<TrackerMatch, 'domain' | 'category' | 'company'>

export interface ReportPii {
  type: PiiType
  masked_value: string
  destination: string
}

export interface ReportRequestDto {
  url: string
  trackers: ReportTracker[]
  piis: ReportPii[]
  /** Nombre de données que montre le popup, repris dans les textes. La note, elle, compte les envois (piis) */
  data_count: number
  cookie_count: number
  non_eu_destination_ratio: number
}

export interface ReportResponse {
  url: string
  grade: RgpdGrade
  score: number
  trackers: ReportTracker[]
  piis: ReportPii[]
  summary: string
  recommendations: string[]
}
