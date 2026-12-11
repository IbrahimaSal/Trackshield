import { describe, it, expect } from 'vitest'
import type { TrackerMatch } from '@trackshield/shared-types'
import { KNOWN_TRACKERS } from '../src/background/known-trackers.js'
import { findKnownTracker, nameDestination, nameTracker } from '../src/background/tracker-naming.js'

const UNKNOWN: TrackerMatch = { domain: 'cdn.inconnu.io', category: 'analytics', company: 'inconnu', requestCount: 1 }

describe('Référentiel des trackers', () => {
  it('couvre au moins 30 trackers', () => {
    expect(Object.keys(KNOWN_TRACKERS).length).toBeGreaterThanOrEqual(30)
  })

  it.each(Object.entries(KNOWN_TRACKERS))('%s a une description courte et sans jargon', (_, tracker) => {
    expect(tracker.description.length).toBeLessThanOrEqual(100)
    expect(tracker.description).not.toMatch(/pixel|sdk|beacon|endpoint/i)
  })

  it.each(['Google', 'Facebook', 'Twitter', 'HubSpot'])(
    'rattache tous les produits %s à une même entreprise, pour ne notifier qu’une fois',
    (brand) => {
      const products = Object.values(KNOWN_TRACKERS).filter((t) => t.displayName.startsWith(brand))
      expect(new Set(products.map((t) => t.company))).toEqual(new Set([brand]))
    },
  )

  it('donne une entreprise à chaque produit dont la marque en a plusieurs', () => {
    const byBrand = new Map<string, Set<string>>()
    for (const { displayName } of Object.values(KNOWN_TRACKERS)) {
      const brand = displayName.split(' ')[0]!
      byBrand.set(brand, (byBrand.get(brand) ?? new Set<string>()).add(displayName))
    }
    const orphans = Object.values(KNOWN_TRACKERS)
      .filter((t) => byBrand.get(t.displayName.split(' ')[0]!)!.size > 1 && !t.company)
      .map((t) => t.displayName)

    expect(orphans).toEqual([])
  })

  it.each([
    ['https://doubleclick.net/x', 'Google Ads'],
    ['https://stats.g.doubleclick.net/x', 'Google Ads'],
    ['https://ad.doubleclick.net/x', 'Google Display Ads'],
    ['https://www.google-analytics.com/collect', 'Google Analytics'],
    ['https://twitter.com/i/adsct?p=1', 'Twitter Pixel'],
    ['https://www.facebook.com/tr?id=1&ev=PageView', 'Facebook Pixel'],
    ['https://www.facebook.com/tr/', 'Facebook Pixel'],
    ['https://t.co/abc', 'Twitter Analytics'],
  ])('reconnaît %s comme %s', (url, name) => {
    expect(findKnownTracker(url)?.displayName).toBe(name)
  })

  it.each([
    'https://twitter.com/accueil',
    'https://notdoubleclick.net/x',
    'https://www.facebook.com/trending',
    'http://localhost:3000/x',
  ])('ne reconnaît pas %s', (url) => {
    expect(findKnownTracker(url)).toBeUndefined()
  })
})

describe('nameTracker', () => {
  it('affiche le domaine brut d’un tracker inconnu et garde la catégorie des listes', () => {
    expect(nameTracker(UNKNOWN, 'https://cdn.inconnu.io/a')).toEqual({ ...UNKNOWN, displayName: 'cdn.inconnu.io' })
  })
})

describe('nameDestination', () => {
  const pii = { type: 'EMAIL' as const, maskedValue: 'je••••@example.com', destination: 'cdn.inconnu.io', timestamp: 1 }

  it('laisse un destinataire inconnu sans nom, avec la catégorie des listes', () => {
    const named = nameDestination(pii, 'https://cdn.inconnu.io/a', 'advertising')
    expect(named.destinationName).toBeUndefined()
    expect(named.destinationCategory).toBe('advertising')
  })

  it('classe en « other » un destinataire absent du référentiel et des listes', () => {
    expect(nameDestination(pii, 'https://cdn.inconnu.io/a', undefined).destinationCategory).toBe('other')
  })
})
