import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { resolve } from 'node:path'
import { chromium, expect, test, type BrowserContext, type Page, type Worker } from '@playwright/test'

interface SentNotification {
  title: string
  message: string
}

// Seule partie de l'API Chrome utilisée ici, exécutée dans le service worker
declare const chrome: {
  notifications: {
    create(options: SentNotification): void
    getAll(): Promise<Record<string, boolean>>
  }
  storage: {
    local: {
      get(key: string): Promise<Record<string, unknown>>
      remove(key: string): Promise<void>
    }
  }
}
declare const globalThis: { sentNotifications: SentNotification[] }

const EXTENSION = resolve(__dirname, '../apps/plugin/dist')
const EMAIL = 'jean.test@example.com'

const PAGES: Record<string, string> = {
  '/propre': '<h1>Page sans collecte</h1>',
  // 127.0.0.1 joue l'autre entreprise : le même serveur, sous une adresse qui n'est pas celle du site visité
  '/fuite': `<h1>Page qui transmet un e-mail</h1>
    <script>setTimeout(() => fetch(\`http://127.0.0.1:\${location.port}/collecte?email=${encodeURIComponent(EMAIL)}\`, { mode: 'no-cors' }), 500)</script>`,
}

interface TabState {
  domain: string | null
  piis: unknown[]
}

let site: Server
let siteUrl: string
let context: BrowserContext
let worker: Worker
let page: Page

test.beforeAll(async () => {
  site = createServer((request, response) => {
    response.setHeader('Content-Type', 'text/html; charset=utf-8')
    response.end(PAGES[request.url ?? ''] ?? '')
  })
  await new Promise<void>((ready) => site.listen(0, ready))
  siteUrl = `http://localhost:${(site.address() as AddressInfo).port}`
})

test.afterAll(() => {
  site.close()
})

// Un navigateur neuf par test : l'extension se souvient des données déjà notifiées
test.beforeEach(async () => {
  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`],
  })
  worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
  page = context.pages()[0] ?? await context.newPage()
  await recordNotifications()
})

test.afterEach(async () => {
  await context.close()
})

/** Note chaque notification demandée à Chrome, sans l'empêcher. */
function recordNotifications(): Promise<void> {
  return worker.evaluate(() => {
    const create = chrome.notifications.create.bind(chrome.notifications)
    globalThis.sentNotifications = []
    chrome.notifications.create = (options) => {
      globalThis.sentNotifications.push(options)
      create(options)
    }
  })
}

function sentNotifications(): Promise<SentNotification[]> {
  return worker.evaluate(() => globalThis.sentNotifications)
}

/** Nombre de notifications que Chrome a réellement acceptées. */
function countShownNotifications(): Promise<number> {
  return worker.evaluate(async () => Object.keys(await chrome.notifications.getAll()).length)
}

/** Visite une page et attend que l'extension y ait détecté le nombre de données attendu. */
async function visit(path: string, expectedPiis: number): Promise<void> {
  // Sans cela, on pourrait lire l'état laissé par la visite précédente
  await worker.evaluate(() => chrome.storage.local.remove('tabState'))
  await page.goto(`${siteUrl}${path}`)

  await expect.poll(async () => {
    const state = await worker.evaluate(
      async () => (await chrome.storage.local.get('tabState'))['tabState'] as TabState | undefined,
    )
    return state?.domain === 'localhost' ? state.piis.length : -1
  }).toBe(expectedPiis)
}

test('une page sans collecte ne notifie pas', async () => {
  await visit('/propre', 0)

  expect(await sentNotifications()).toHaveLength(0)
})

test('une page qui transmet un e-mail notifie une fois, sans l’e-mail en clair', async () => {
  await visit('/fuite', 1)

  await expect.poll(countShownNotifications).toBe(1)
  const sent = await sentNotifications()
  expect(sent).toHaveLength(1)
  expect(sent[0]!.title).toBe('127.0.0.1 a reçu votre adresse e-mail')
  expect(sent[0]!.message).toBe('Autre · pendant votre visite sur localhost')
  expect(JSON.stringify(sent)).not.toContain(EMAIL)
})

test('recharger la page ne notifie pas de nouveau', async () => {
  await visit('/fuite', 1)
  await expect.poll(countShownNotifications).toBe(1)

  await visit('/fuite', 1)

  expect(await sentNotifications()).toHaveLength(1)
})
