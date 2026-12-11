import { readFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { resolve } from 'node:path'
import { chromium, expect, test, type BrowserContext, type Page, type Worker } from '@playwright/test'

// Seule partie de l'API Chrome utilisée ici, exécutée dans le service worker
declare const chrome: {
  storage: {
    local: {
      get(key: string): Promise<Record<string, unknown>>
      set(items: Record<string, unknown>): Promise<void>
    }
  }
}

const EXTENSION = resolve(__dirname, '../apps/plugin/dist')
const ANALYZER_URL = 'http://localhost:8100'
const UNREACHABLE_URL = 'http://localhost:8199'
const EMAIL = 'jean.test@example.com'
// Présent dans les listes embarquées, et redirigé vers la machine locale : rien ne part chez Google
const TRACKER = 'www.google-analytics.com'

const PAGES: Record<string, string> = {
  '/propre': '<h1>Page sans collecte</h1>',
  '/fuite': `<h1>Page qui transmet un e-mail</h1>
    <script>setTimeout(() => fetch('/collecte?email=${encodeURIComponent(EMAIL)}'), 500)</script>`,
  // La requête échoue (le serveur local ne parle pas HTTPS), mais l'extension l'a vue, une seule fois
  '/tracker': `<h1>Page qui transmet un e-mail à un tracker</h1>
    <script>setTimeout(() => fetch('https://${TRACKER}:' + location.port + '/collecte?email=${encodeURIComponent(EMAIL)}'), 500)</script>`,
}

interface TabState {
  domain: string | null
  trackers: unknown[]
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

  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    args: [
      `--disable-extensions-except=${EXTENSION}`,
      `--load-extension=${EXTENSION}`,
      `--host-resolver-rules=MAP ${TRACKER} 127.0.0.1`,
    ],
  })
  worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
  page = context.pages()[0] ?? await context.newPage()
})

test.afterAll(async () => {
  await context.close()
  site.close()
})

test.beforeEach(async () => {
  await useAnalyzer(ANALYZER_URL)
})

test.afterEach(async () => {
  for (const other of context.pages()) {
    if (other !== page) await other.close()
  }
})

function useAnalyzer(url: string): Promise<void> {
  return worker.evaluate((analyzerUrl) => chrome.storage.local.set({ analyzerUrl }), url)
}

function readTabState(): Promise<TabState | undefined> {
  return worker.evaluate(async () => (await chrome.storage.local.get('tabState'))['tabState'] as TabState | undefined)
}

/** Visite une page, puis ouvre le popup avec ce que l'extension y a détecté. */
async function openPopupOn(path: string, expectedPiis: number, expectedTrackers = 0): Promise<Page> {
  await page.bringToFront()

  let visited: TabState | undefined
  // Juste après son démarrage, l'extension charge encore ses listes de trackers : on recharge la page au besoin
  await expect(async () => {
    await page.goto(`${siteUrl}${path}`)
    await expect.poll(async () => {
      visited = await readTabState()
      return visited?.domain === 'localhost' ? [visited.piis.length, visited.trackers.length] : null
    }, { timeout: 3000 }).toEqual([expectedPiis, expectedTrackers])
  }).toPass()

  const popup = await context.newPage()
  await popup.goto(`chrome-extension://${new URL(worker.url()).host}/src/popup/popup.html`)

  // Le popup charge des polices Google (BUG-010), comptées comme trackers de cet onglet.
  // On les charge toutes maintenant, sinon elles écrasent l'état restauré en cours de test.
  await popup.evaluate(async () => {
    await Promise.allSettled(Array.from(document.fonts, (font) => font.load()))
  })

  // Ouvert dans un onglet, le popup écrase l'état de la page visitée : on attend, puis on le restaure
  await expect.poll(async () => (await readTabState())?.domain).not.toBe('localhost')
  await worker.evaluate((tabState) => chrome.storage.local.set({ tabState }), visited)
  return popup
}

test('une page sans collecte obtient A', async () => {
  const popup = await openPopupOn('/propre', 0)

  await expect(popup.getByText('Score RGPD : A')).toBeVisible()
})

test('une page qui transmet un e-mail obtient C, avec l’e-mail masqué', async () => {
  const popup = await openPopupOn('/fuite', 1)

  await expect(popup.getByText('Score RGPD : C')).toBeVisible()
  await expect(popup.locator('body')).toContainText('je••••@example.com')
  await expect(popup.locator('body')).not.toContainText(EMAIL)
})

test('son rapport affiche C et 74/100, sans l’e-mail en clair', async () => {
  const popup = await openPopupOn('/fuite', 1)

  await popup.getByRole('button', { name: 'Rapport', exact: true }).click()
  await popup.getByRole('button', { name: 'Générer le rapport' }).click()

  await expect(popup.getByText('74.0 / 100')).toBeVisible()
  await expect(popup.locator('body')).toContainText('(grade C)')
  await expect(popup.locator('body')).not.toContainText(EMAIL)
})

test('le rapport d’une page avec tracker le nomme et masque l’e-mail, aussi dans le HTML téléchargé', async () => {
  const popup = await openPopupOn('/tracker', 1, 1)

  await popup.getByRole('button', { name: 'Rapport', exact: true }).click()
  await popup.getByRole('button', { name: 'Générer le rapport' }).click()

  await expect(popup.getByText('google-analytics', { exact: true })).toBeVisible()
  await expect(popup.locator('body')).toContainText('je••••@example.com')
  await expect(popup.locator('body')).not.toContainText(EMAIL)

  const downloading = popup.waitForEvent('download')
  await popup.getByRole('button', { name: 'Télécharger HTML' }).click()
  const html = await readFile(await (await downloading).path(), 'utf8')

  expect(html).toContain('google-analytics')
  expect(html).toContain('je••••@example.com')
  expect(html).not.toContain(EMAIL)
})

test('sans analyseur, le popup affiche « non calculé », jamais A', async () => {
  await useAnalyzer(UNREACHABLE_URL)
  // Attendre l'échec de l'appel : « non calculé » s'affiche aussi pendant le chargement
  const refused = context.waitForEvent('requestfailed', (request) => request.url() === `${UNREACHABLE_URL}/score`)

  const popup = await openPopupOn('/propre', 0)
  await refused

  await expect(popup.getByText('Score RGPD : non calculé')).toBeVisible()
  await expect(popup.getByText('Score RGPD : A')).toHaveCount(0)
})
