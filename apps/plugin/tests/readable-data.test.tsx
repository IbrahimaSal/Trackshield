import { describe, it, expect, vi, beforeAll, afterAll, afterEach } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import type { PiiDetection, PiiType } from '@trackshield/shared-types'
import { KNOWN_COOKIES } from '../src/background/known-cookies.js'
import { KNOWN_PARAMS } from '../src/background/known-params.js'
import { PiiBox } from '../src/popup/components/blocks/PiiBox.js'

vi.mock('../src/background/tracker-matcher.js', () => ({
  TrackerMatcherService: class {
    init = async (): Promise<void> => {}
    match = (): null => null
  },
}))

type Listener = (...args: unknown[]) => void

/** Noms techniques qu'un utilisateur ne doit jamais voir. */
const INTERNAL_NAME = /ID_PUB|COMPORT|ls:|ck:|\bPII\b|\bUTM\b|utm_|OB-|__|_pin|_cb/

// Ce que des sites rangent dans le navigateur, relevé sur lemonde.fr, plus une clé inconnue
const STORED: Record<string, string> = {
  'ck:_pin_unauth': 'dWlkPVpUazFOekk1',
  'ls:_cb': 'DwS8kQBvNp2xCdE4',
  'ls:_cb_svref': 'external-referrer',
  'ls:OB-USER-TOKEN': '3b9f1c2a-7d44-4e1a',
  'ls:OB-CNSNT-2': 'CQqeXyZAAAAABBBBCCCC',
  'ck:__spdt': '8e2f5a1b9c3d4e6f',
  'ck:_fbp': 'fb.1.1700000000.123456789',
  'ls:cle_inconnue_du_site': '81e6aa02bb13cc24',
}

let detections: PiiDetection[] = []

/** Fait tourner le vrai service worker sur des requêtes de toutes les origines possibles. */
async function detectEverything(): Promise<PiiDetection[]> {
  let onRequest: Listener = () => {}
  let onHeaders: Listener = () => {}
  let onMessage: Listener = () => {}
  let saved: PiiDetection[] = []
  vi.stubGlobal('chrome', {
    webRequest: {
      onBeforeRequest: { addListener: (listener: Listener) => { onRequest = listener } },
      onBeforeSendHeaders: { addListener: (listener: Listener) => { onHeaders = listener } },
    },
    runtime: { onMessage: { addListener: (listener: Listener) => { onMessage = listener } }, getURL: (path: string) => path },
    tabs: {
      onActivated: { addListener: vi.fn() },
      onUpdated: { addListener: vi.fn() },
      query: vi.fn(async () => [{ id: 1, url: 'https://www.lemonde.fr/' }]),
    },
    action: { setBadgeText: vi.fn(), setBadgeBackgroundColor: vi.fn() },
    storage: {
      local: {
        get: vi.fn(async () => ({})),
        set: vi.fn(async ({ tabState }: { tabState?: { piis: PiiDetection[] } }) => {
          if (tabState) saved = structuredClone(tabState.piis)
        }),
      },
      session: { get: vi.fn(async () => ({})), set: vi.fn(async () => {}) },
    },
    notifications: { create: vi.fn() },
  })
  await import('../src/background/index.js')

  onMessage({ kind: 'storage-values', values: STORED }, { tab: { id: 1 } })
  const params = Object.keys(KNOWN_PARAMS).map((name) => `${name}=valeur-${name}-123456`).join('&')
  const patterns = 'email=jean.test@example.com&tel=0612345678&lat=48.8566&lng=2.3522'
    + '&session_id=a1b2c3d4e5&canvas=f6e5d4c3b2&_pinterest_ct_ua=Z9y8x7w6'
  onRequest({ tabId: 1, url: `https://collecte.example/a?${params}&${patterns}` })
  onRequest({ tabId: 1, url: `https://ct.pinterest.com/v3?${Object.values(STORED).map((v, i) => `s${i}=${v}`).join('&')}` })
  const cookie = Object.keys(KNOWN_COOKIES).map((name) => `${name}=cookie-${name}-123456`).join('; ')
  onHeaders({ tabId: 1, url: 'https://collecte.example/c', requestHeaders: [{ name: 'Cookie', value: cookie }] })
  await new Promise((done) => setTimeout(done, 0))
  return saved
}

beforeAll(async () => {
  detections = await detectEverything()
})

afterAll(() => {
  vi.unstubAllGlobals()
})

afterEach(cleanup)

describe('Chaque donnée est nommée en clair', () => {
  it('couvre toutes les origines : adresse, cookie et stockage du navigateur', () => {
    expect(new Set(detections.map((d) => d.source ?? 'motif'))).toEqual(new Set(['motif', 'url', 'cookie', 'storage']))
    expect(new Set(detections.map((d) => d.type))).toEqual(new Set(['EMAIL', 'TEL', 'LOC', 'ID_PUB', 'COMPORTEMENT', 'DEVICE']))
  })

  it('donne à chaque détection un nom et une explication sans nom technique', () => {
    const unreadable = detections.filter((d) => !d.label || !d.description || INTERNAL_NAME.test(`${d.label} ${d.description}`))

    expect(unreadable.map((d) => `${d.type}/${d.source ?? 'motif'}: ${d.label ?? 'sans nom'}`)).toEqual([])
  })

  it('reconnaît d’où viennent les identifiants rangés dans le navigateur', () => {
    const labels = detections.filter((d) => d.source === 'storage').map((d) => d.label)

    expect(labels).toEqual(expect.arrayContaining([
      'Identifiant Pinterest',
      'Identifiant Chartbeat',
      'Identifiant Outbrain',
      'Identifiant Spotify',
      'Identifiant Facebook Pixel',
      'Votre choix sur les cookies',
      'Code gardé dans votre navigateur',
    ]))
  })

  it('montre pour chaque ligne ce que c’est, la valeur masquée et qui la reçoit', () => {
    const pinterest = detections.find((d) => d.label === 'Identifiant Pinterest' && d.source === 'storage')!

    render(<PiiBox detections={[pinterest]} />)

    expect(screen.getByText('Identifiant Pinterest')).toBeInTheDocument()
    expect(screen.getByText('dWlk••••')).toBeInTheDocument()
    expect(screen.getByText('envoyé à Pinterest')).toHaveAttribute('title', 'ct.pinterest.com')
  })

  it.each<[PiiType, string]>([
    ['EMAIL', 'Votre adresse e-mail'],
    ['TEL', 'Votre numéro de téléphone'],
    ['LOC', 'Votre localisation'],
    ['ID_PUB', 'Identifiant publicitaire'],
    ['COMPORTEMENT', 'Votre navigation'],
    ['DEVICE', 'Votre appareil'],
  ])('nomme une donnée %s même sans libellé', (type, name) => {
    const { container } = render(
      <PiiBox detections={[{ type, maskedValue: 'abcd••••', destination: 'collecte.example', timestamp: 1 }]} />,
    )

    expect(screen.getByText(name)).toBeInTheDocument()
    expect(container.textContent).not.toMatch(INTERNAL_NAME)
  })
})
