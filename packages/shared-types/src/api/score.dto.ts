import type { PiiType } from '../domain/pii.types.js'

// POST /score de l'analyseur FastAPI : miroir de apps/analyzer/src/api/schemas.py,
// vérifié des deux côtés avec contracts/score.json.

export interface ScoreRequestDto {
  tracker_count: number
  /** Une entrée par donnée détectée, sans doublons. L'analyseur décide lesquelles comptent. */
  pii_types: PiiType[]
  cookie_count: number
  non_eu_destination_ratio: number
}
