import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import type { TrackerMatch } from '@trackshield/shared-types'

const listed = vi.hoisted(() => ({ tracker: null as TrackerMatch | null }))

vi.mock('../src/background/tracker-matcher.js', () => ({
  TrackerMatcherService: class {
    init = async (): Promise<void> => {}
    match = (): TrackerMatch | null => listed.tracker
  },
}))

type RequestListener = (details: Record<string, unknown>) => void

const EMAIL = 'jean.test@example.com'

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

function sendEmailTo(host: string, email = EMAIL): void {
  onRequest({ tabId: 1, url: `https://${host}/collecte?email=${email}` })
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

  it('notifie quand une donnée personnelle part dans une requête', async () => {
    sendEmailTo('tracker.example')
    await settle()

    expect(create).toHaveBeenCalledTimes(1)
    expect(create.mock.calls[0]![0]).toMatchObject({
      title: 'tracker.example a reçu votre adresse e-mail',
      message: 'Autre',
    })
    expect(JSON.stringify(create.mock.calls)).not.toContain(EMAIL)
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
      message: 'Réseaux sociaux',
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

  it('notifie quand une donnée personnelle part dans un cookie', async () => {
    onHeaders({
      tabId: 1,
      url: 'https://facebook.com/tr',
      requestHeaders: [{ name: 'Cookie', value: '_fbp=fb.1.123456789.987654321' }],
    })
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
