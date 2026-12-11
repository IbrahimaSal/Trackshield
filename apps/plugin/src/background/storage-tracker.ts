import { isIdentifierKey, namesAPerson } from './known-storage-keys.js'

export interface StoredPiiMatch {
  key: string
  value: string
  maskedValue: string
}

const MIN_VALUE_LENGTH = 8

const WRITTEN_DATE = /^\d{4}-\d{2}-\d{2}([T ][\d:.]+(Z|[+-]\d{2}:?\d{2})?)?$/
// En dehors de ces années, un nombre de 10 ou 13 chiffres est plutôt un identifiant
const OLDEST_DATE = Date.UTC(2010, 0, 1)
const LATEST_DATE = Date.UTC(2040, 0, 1)

/** Les sites rangent l'heure d'une visite : elle repart avec leurs requêtes sans désigner personne. */
function isDate(value: string): boolean {
  // Dans un cookie, les deux-points et les espaces sont encodés
  if (WRITTEN_DATE.test(value.replace(/%3A/gi, ':').replace(/%20/g, ' '))) return true
  if (!/^(\d{10}|\d{13})$/.test(value)) return false
  const time = value.length === 10 ? Number(value) * 1000 : Number(value)
  return time >= OLDEST_DATE && time < LATEST_DATE
}

export class StorageTracker {
  private stored = new Map<string, string>()

  addValues(values: Record<string, string>): void {
    const entries = Object.entries(values)
    // Écartées à la valeur et pas seulement au nom : les régies recopient le choix sur les cookies sous les leurs
    const ignored = new Set(entries.filter(([key]) => !isIdentifierKey(key)).map(([, value]) => value))
    for (const [key, value] of entries) {
      if (value.length >= MIN_VALUE_LENGTH && !ignored.has(value) && (namesAPerson(key) || !isDate(value))) {
        this.stored.set(key, value)
      }
    }
  }

  findInRequest(url: string, body?: string): StoredPiiMatch[] {
    const haystack = body ? `${url} ${body}` : url
    const seen = new Set<string>()
    const matches: StoredPiiMatch[] = []

    for (const [key, value] of this.stored.entries()) {
      if (haystack.includes(value) && !seen.has(value)) {
        seen.add(value)
        matches.push({ key, value, maskedValue: StorageTracker.mask(value) })
      }
    }

    return matches
  }

  clear(): void {
    this.stored.clear()
  }

  static mask(value: string): string {
    return value.slice(0, 4) + '••••'
  }
}
