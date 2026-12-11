import type { RgpdScore } from '@trackshield/shared-types'

const DEFAULT_ANALYZER_URL = 'http://localhost:8000'
const TIMEOUT_MS = 5000

interface ScoreInput {
  trackerCount: number
  piiCount: number
}

/** Demande le score RGPD à l'analyseur FastAPI (ADR-010). Retourne null s'il ne répond pas. */
export async function fetchScore({ trackerCount, piiCount }: ScoreInput): Promise<RgpdScore | null> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const { analyzerUrl } = await chrome.storage.local.get('analyzerUrl') as { analyzerUrl?: string }
    const response = await fetch(`${analyzerUrl ?? DEFAULT_ANALYZER_URL}/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        tracker_count: trackerCount,
        pii_count: piiCount,
        // Pas encore mesurés : voir BUG-007
        cookie_count: 0,
        non_eu_destination_ratio: 0,
      }),
    })
    if (!response.ok) return null
    return await response.json() as RgpdScore
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}
