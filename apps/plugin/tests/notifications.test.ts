import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { PiiType, TrackerMatch } from '@trackshield/shared-types'
import { PiiDetector } from '../src/background/pii-detector.js'

const listed = vi.hoisted(() => ({ tracker: null as TrackerMatch | null }))

vi.mock('../src/background/tracker-matcher.js', () => ({
  TrackerMatcherService: class {
    init = async (): Promise<void> => {}
    match = (): TrackerMatch | null => listed.tracker
  },
}))

// Son envoi différé de 5 secondes se déclencherait après la fin du test, sans `chrome`
vi.mock('../src/background/sync-client.js', () => ({
  SyncClient: class {
    enqueue = (): void => {}
  },
}))

type RequestListener = (details: Record<string, unknown>) => void

const EMAIL = 'jean.test@example.com'
const SITE = 'https://www.boutique.fr'

/** Chaque type de donnée, avec une requête qui la transporte. Un nouveau type doit dire s'il alerte. */
const BY_TYPE: Record<PiiType, { query: string; alert: string | null }> = {
  EMAIL: { query: `email=${EMAIL}`, alert: 'tracker.example a reçu votre adresse e-mail' },
  TEL: { query: 'phone=0612345678', alert: 'tracker.example a reçu votre numéro de téléphone' },
  LOC: { query: 'lat=48.8566&lon=2.3522', alert: 'tracker.example a reçu votre localisation' },
  ID_PUB: { query: 'fbclid=IwAR0abcdef123456', alert: null },
  COMPORTEMENT: { query: 'utm_source=newsletter', alert: null },
  DEVICE: { query: 'canvas=a1b2c3d4e5', alert: null },
}

let session: Record<string, unknown>
let onRequest: RequestListener
let onHeaders: RequestListener
const create = vi.fn()

/** Charge le service worker comme Chrome le fait au démarrage. Le stockage de session survit au redémarrage. */
async function startServiceWorker(): Promise<void> {
  vi.resetModules()
  vi.stubGlobal('chrome', {
    webRequest: {
      onBeforeRequest: { addListener: (listener: RequestListener) => { onRequest = listener } },
      onBeforeSendHeaders: { addListener: (listener: RequestListener) => { onHeaders = listener } },
    },
    runtime: { onMessage: { addListener: vi.fn() }, getURL: (path: string) => path },
    tabs: {
      onActivated: { addListener: vi.fn() },
      onUpdated: { addListener: vi.fn() },
      query: vi.fn(async () => []),
      get: vi.fn(async () => ({ url: `${SITE}/panier` })),
    },
    action: { setBadgeText: vi.fn(), setBadgeBackgroundColor: vi.fn() },
    storage: {
      local: { get: vi.fn(async () => ({})), set: vi.fn(async () => {}) },
      session: {
        get: vi.fn(async (key: string) => ({ [key]: session[key] })),
        set: vi.fn(async (items: Record<string, unknown>) => { Object.assign(session, structuredClone(items)) }),
      },
    },
    notifications: { create },
  })
  await import('../src/background/index.js')
}

/** Ce que Chrome dit d'une requête lancée par la page visitée. */
const FROM_PAGE = { tabId: 1, frameId: 0, parentFrameId: -1, type: 'xmlhttprequest', initiator: SITE }
/** Ce qui change quand elle vient d'un cadre intégré à la page. */
const IN_FRAME = { frameId: 4, parentFrameId: 0 }

function send(url: string, details: Record<string, unknown> = {}): void {
  onRequest({ ...FROM_PAGE, url, ...details })
}

function sendEmailTo(host: string, email = EMAIL): void {
  send(`https://${host}/collecte?email=${email}`)
}

/** Laisse se terminer les accès au stockage déclenchés par la requête. */
function settle(): Promise<void> {
  return new Promise((done) => setTimeout(done, 0))
}

describe('Notifications', () => {
  beforeEach(async () => {
    session = {}
    listed.tracker = null
    create.mockClear()
    await startServiceWorker()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('notifie quand une donnée part vers une autre entreprise, en disant sur quel site', async () => {
    sendEmailTo('tracker.example')
    await settle()

    expect(create).toHaveBeenCalledTimes(1)
    expect(create.mock.calls[0]![0]).toMatchObject({
      title: 'tracker.example a reçu votre adresse e-mail',
      message: 'Autre · pendant votre visite sur boutique.fr',
    })
    expect(JSON.stringify(create.mock.calls)).not.toContain(EMAIL)
  })

  it.each(Object.entries(BY_TYPE))('n’alerte que pour une donnée sensible : %s', async (type, { query, alert }) => {
    const url = `https://tracker.example/collecte?${query}`
    // Sans cela, une donnée non détectée ferait passer le test
    expect(new PiiDetector().scan(url).map((pii) => pii.type)).toContain(type)

    send(url)
    await settle()

    expect(create.mock.calls.map(([options]) => options.title)).toEqual(alert ? [alert] : [])
  })

  it.each(['boutique.fr', 'www.boutique.fr', 'api.boutique.fr'])(
    'ne notifie pas quand la donnée va au site visité : %s',
    async (host) => {
      sendEmailTo(host)
      await settle()

      expect(create).not.toHaveBeenCalled()
    },
  )

  // Valeurs relevées dans Chrome : un formulaire ou un lien désigne la page d'où il part
  it('notifie quand un formulaire ou un lien envoie la donnée à une autre entreprise', async () => {
    send(`https://liste.example/inscription?email=${EMAIL}`, { type: 'main_frame' })
    await settle()

    expect(create.mock.calls[0]![0]).toMatchObject({
      title: 'liste.example a reçu votre adresse e-mail',
      message: 'Autre · pendant votre visite sur boutique.fr',
    })
  })

  it.each([
    ['la page ouverte est du même site', `https://compte.boutique.fr/connexion?email=${EMAIL}`, SITE],
    ['l’adresse est saisie par l’utilisateur', `https://liste.example/?email=${EMAIL}`, undefined],
  ])('ne notifie pas à l’ouverture d’une page quand %s', async (_, url, initiator) => {
    send(url, { type: 'main_frame', initiator })
    await settle()

    expect(create).not.toHaveBeenCalled()
  })

  it('compare au site de l’onglet quand la requête vient d’un cadre intégré', async () => {
    send(`https://paiement.example/collecte?email=${EMAIL}`, { ...IN_FRAME, initiator: 'https://paiement.example' })
    await settle()

    expect(create.mock.calls[0]![0]).toMatchObject({
      title: 'paiement.example a reçu votre adresse e-mail',
      message: 'Autre · pendant votre visite sur boutique.fr',
    })
  })

  it('retient la page qui envoie en se fermant, quand l’onglet affiche déjà la suivante', async () => {
    vi.mocked(chrome.tabs.get).mockImplementation(async () => ({ url: 'https://ailleurs.example/' }) as chrome.tabs.Tab)

    // Valeurs relevées dans Chrome : la page qu'on quitte n'a plus le cadre numéro 0
    send(`https://api.boutique.fr/collecte?email=${EMAIL}`, { type: 'ping', frameId: 2 })
    await settle()

    expect(create).not.toHaveBeenCalled()
  })

  it('ne notifie pas pour un cadre qui envoie pendant que la page se ferme', async () => {
    vi.mocked(chrome.tabs.get).mockImplementation(async () => ({ url: 'https://ailleurs.example/' }) as chrome.tabs.Tab)

    // Valeurs relevées dans Chrome : l'onglet affiche déjà la page suivante, le site quitté est perdu
    send(`https://api.boutique.fr/collecte?email=${EMAIL}`, {
      type: 'ping',
      frameId: 4,
      parentFrameId: 2,
      initiator: 'https://paiement.example',
      documentLifecycle: 'pending_deletion',
    })
    await settle()

    expect(create).not.toHaveBeenCalled()
  })

  it('ne notifie pas quand le site visité est inconnu', async () => {
    vi.mocked(chrome.tabs.get).mockImplementation(async () => { throw new Error('onglet fermé') })

    send(`https://tracker.example/collecte?email=${EMAIL}`, IN_FRAME)
    await settle()

    expect(create).not.toHaveBeenCalled()
  })

  it('garde le nom reconnu quand le même domaine sert aussi à autre chose', async () => {
    listed.tracker = { domain: 'twitter.com', category: 'analytics', company: 'twitter', requestCount: 1 }
    vi.mocked(chrome.tabs.query).mockImplementation(async () => [{ id: 1, url: 'https://boutique.fr/' } as chrome.tabs.Tab])

    onRequest({ tabId: 1, url: 'https://twitter.com/widgets.js' })
    onRequest({ tabId: 1, url: 'https://twitter.com/i/adsct' })
    await settle()

    expect(chrome.storage.local.set).toHaveBeenLastCalledWith({
      tabState: expect.objectContaining({
        trackers: [expect.objectContaining({ displayName: 'Twitter Pixel', requestCount: 2 })],
      }),
    })
  })

  it('nomme un destinataire connu et donne sa catégorie', async () => {
    sendEmailTo('pixel.facebook.com')
    await settle()

    expect(create.mock.calls[0]![0]).toMatchObject({
      title: 'Facebook Pixel a reçu votre adresse e-mail',
      message: 'Réseaux sociaux · pendant votre visite sur boutique.fr',
    })
  })

  it('transmet au popup un tracker nommé d’après le référentiel', async () => {
    listed.tracker = { domain: 'www.google-analytics.com', category: 'advertising', company: 'google-analytics', requestCount: 1 }
    vi.mocked(chrome.tabs.query).mockImplementation(async () => [{ id: 1, url: 'https://boutique.fr/' } as chrome.tabs.Tab])

    onRequest({ tabId: 1, url: 'https://www.google-analytics.com/collect' })
    await settle()

    expect(chrome.storage.local.set).toHaveBeenLastCalledWith({
      tabState: expect.objectContaining({
        trackers: [expect.objectContaining({ displayName: 'Google Analytics', category: 'analytics' })],
      }),
    })
  })

  it('ne notifie pas pour un identifiant envoyé dans un cookie', async () => {
    onHeaders({
      ...FROM_PAGE,
      url: 'https://facebook.com/tr',
      requestHeaders: [{ name: 'Cookie', value: '_fbp=fb.1.123456789.987654321' }],
    })
    await settle()

    expect(create).not.toHaveBeenCalled()
  })

  it('ne notifie qu’une fois la même donnée vers la même entreprise, même à deux adresses', async () => {
    sendEmailTo('pixel.facebook.com')
    send(`https://www.facebook.com/tr?email=${EMAIL}`)
    await settle()

    expect(create).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['deux produits de Google', 'www.google-analytics.com', 'ad.doubleclick.net'],
    ['deux adresses d’une entreprise inconnue', 'a.tracker.example', 'b.tracker.example'],
  ])('ne notifie qu’une fois la même donnée envoyée à %s', async (_, first, second) => {
    sendEmailTo(first)
    sendEmailTo(second)
    await settle()

    expect(create).toHaveBeenCalledTimes(1)
  })

  it('ne notifie qu’une fois la même donnée vers le même destinataire', async () => {
    sendEmailTo('tracker.example')
    sendEmailTo('tracker.example')
    await settle()
    sendEmailTo('tracker.example')
    await settle()

    expect(create).toHaveBeenCalledTimes(1)
  })

  it('notifie de nouveau pour un autre destinataire', async () => {
    sendEmailTo('tracker.example')
    sendEmailTo('autre.example')
    await settle()

    expect(create).toHaveBeenCalledTimes(2)
  })

  it('notifie de nouveau pour une autre donnée', async () => {
    sendEmailTo('tracker.example')
    sendEmailTo('tracker.example', 'marie.test@example.com')
    await settle()

    expect(create).toHaveBeenCalledTimes(2)
  })

  it('ne répète pas la notification après un redémarrage du service worker', async () => {
    sendEmailTo('tracker.example')
    await settle()

    await startServiceWorker()
    sendEmailTo('tracker.example')
    await settle()

    expect(create).toHaveBeenCalledTimes(1)
  })

  it('continue de notifier après une erreur de lecture du stockage', async () => {
    vi.mocked(chrome.storage.session.get).mockRejectedValueOnce(new Error('stockage indisponible'))

    sendEmailTo('tracker.example')
    await settle()
    sendEmailTo('autre.example')
    await settle()

    expect(create).toHaveBeenCalledTimes(2)
  })
})
