import { describe, it, expect, beforeEach } from 'vitest'
import { StorageTracker } from '../src/background/storage-tracker.js'

describe('StorageTracker — stockage des valeurs', () => {
  let tracker: StorageTracker

  beforeEach(() => {
    tracker = new StorageTracker()
  })

  it('ignore les valeurs de moins de 8 caractères', () => {
    tracker.addValues({ short: 'abc123' })
    const matches = tracker.findInRequest('https://example.com?x=abc123')
    expect(matches).toHaveLength(0)
  })

  it('stocke les valeurs de 8 caractères ou plus', () => {
    tracker.addValues({ token: 'abcdefgh' })
    const matches = tracker.findInRequest('https://example.com?t=abcdefgh')
    expect(matches).toHaveLength(1)
  })

  it('stocke les valeurs de plus de 8 caractères', () => {
    tracker.addValues({ email: 'test@example.com' })
    const matches = tracker.findInRequest('https://pixel.com?em=test@example.com')
    expect(matches).toHaveLength(1)
  })

  it('ignore les clés dont la valeur est vide', () => {
    tracker.addValues({ key: '' })
    const matches = tracker.findInRequest('https://example.com')
    expect(matches).toHaveLength(0)
  })
})

describe('StorageTracker — détection dans les requêtes', () => {
  let tracker: StorageTracker

  beforeEach(() => {
    tracker = new StorageTracker()
  })

  it('détecte une valeur stockée dans une URL', () => {
    tracker.addValues({ userId: 'user-12345678' })
    const matches = tracker.findInRequest('https://tracker.com?uid=user-12345678')
    expect(matches).toHaveLength(1)
    const match = matches[0]!
    expect(match.key).toBe('userId')
    expect(match.value).toBe('user-12345678')
  })

  it('détecte une valeur stockée dans un body POST (JSON)', () => {
    tracker.addValues({ fbclid: 'AZXabcdefgh1234' })
    const body = JSON.stringify({ click_id: 'AZXabcdefgh1234' })
    const matches = tracker.findInRequest('https://tracker.com/event', body)
    expect(matches).toHaveLength(1)
  })

  it("retourne un tableau vide quand aucune valeur n'est présente dans la requête", () => {
    tracker.addValues({ token: 'abcdefgh' })
    const matches = tracker.findInRequest('https://example.com?q=nothing')
    expect(matches).toHaveLength(0)
  })

  it('détecte plusieurs valeurs stockées dans la même requête', () => {
    tracker.addValues({ email: 'user@example.com', phone: '+33612345678' })
    const matches = tracker.findInRequest('https://t.com?em=user@example.com&ph=+33612345678')
    expect(matches).toHaveLength(2)
  })

  it('ne double-détecte pas une même valeur si elle apparaît deux fois', () => {
    tracker.addValues({ id: 'abcdefgh12' })
    const matches = tracker.findInRequest('https://t.com?a=abcdefgh12&b=abcdefgh12')
    expect(matches).toHaveLength(1)
  })
})

describe('StorageTracker — masquage', () => {
  it('masque en gardant les 4 premiers caractères puis ••••', () => {
    expect(StorageTracker.mask('abcdefghij')).toBe('abcd••••')
  })

  it('masque correctement une adresse email', () => {
    expect(StorageTracker.mask('user@example.com')).toBe('user••••')
  })

  it('masque correctement un token long', () => {
    expect(StorageTracker.mask('tok_live_XXXXXXXXXXX')).toBe('tok_••••')
  })
})

describe('StorageTracker — clear', () => {
  it('vide toutes les valeurs stockées', () => {
    const tracker = new StorageTracker()
    tracker.addValues({ token: 'abcdefgh1234' })
    tracker.clear()
    const matches = tracker.findInRequest('https://example.com?t=abcdefgh1234')
    expect(matches).toHaveLength(0)
  })
})

describe('StorageTracker : ce qui ne désigne personne', () => {
  // Forme relevée sur lemonde.fr : la chaîne de consentement IAB (raccourcie) et le mot noté par Chartbeat
  const CONSENT = 'CQvEGIAQvEGIAAKAxAFRDXFsAP'
  const ID = '3b9f1c2a-7d44-4e1a'

  it.each([
    ['ck:euconsent-v2', CONSENT],
    ['ls:OB-CNSNT-2', CONSENT],
    ['ls:_cb_svref', 'external'],
    ['ck:_cb_svref', 'external'],
  ])('ignore la valeur rangée sous %s', (key, value) => {
    const tracker = new StorageTracker()
    tracker.addValues({ [key]: value })

    expect(tracker.findInRequest(`https://t.com?x=${value}`)).toEqual([])
  })

  it('ignore aussi une copie de cette valeur rangée sous un nom inconnu', () => {
    const tracker = new StorageTracker()
    tracker.addValues({ 'ls:copie_d_une_regie': CONSENT, 'ck:euconsent-v2': CONSENT })

    expect(tracker.findInRequest(`https://t.com?c=${CONSENT}`)).toEqual([])
  })

  it('détecte toujours un identifiant rangé à côté', () => {
    const tracker = new StorageTracker()
    tracker.addValues({ 'ck:euconsent-v2': CONSENT, 'ls:OB-USER-TOKEN': ID })

    const matches = tracker.findInRequest(`https://t.com?c=${CONSENT}&u=${ID}`)

    expect(matches.map((m) => m.key)).toEqual(['ls:OB-USER-TOKEN'])
  })
})

describe('StorageTracker : une date ne désigne personne', () => {
  function detects(key: string, value: string): boolean {
    const tracker = new StorageTracker()
    tracker.addValues({ [key]: value })
    return tracker.findInRequest(`https://tracker.example/c?v=${value}`).length > 0
  }

  // Les deux premiers noms sont ceux relevés sur lemonde.fr
  it.each([
    ['en millisecondes', 'ls:OB-USER-TOKEN-CREATION', '1765450000000'],
    ['en secondes', 'ck:lmd_pa', '1765450000'],
    ['un jour écrit en clair', 'ls:derniere_visite', '2026-12-11'],
    ['un instant écrit en clair', 'ls:derniere_visite', '2026-12-11T14:30:00.000Z'],
    ['un instant séparé par un espace', 'ls:derniere_visite', '2026-12-11 14:30:00'],
    ['un instant encodé comme dans un cookie', 'ck:derniere_visite', '2026-12-11T14%3A30%3A00.000Z'],
  ])('ignore une date %s', (_, key, value) => {
    expect(detects(key, value)).toBe(false)
  })

  it.each([
    ['trop grand pour être une date en secondes', '3456789012'],
    ['trop petit pour être une date en secondes', '1034567890'],
    ['trop grand pour être une date en millisecondes', '9876543210123'],
    ['d’une autre longueur', '176545000012'],
    ['précédé d’un préfixe', 'fb.1.1765450000.123456789'],
  ])('détecte encore un identifiant en chiffres %s', (_, value) => {
    expect(detects('ls:visiteur', value)).toBe(true)
  })

  it.each(['ls:lbc_user_id', 'ck:visitor_id', 'ck:_fbp'])(
    'garde un numéro qui ressemble à une date quand son nom dit qu’il désigne la personne : %s',
    (key) => {
      expect(detects(key, '1534567890')).toBe(true)
    },
  )
})
