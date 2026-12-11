import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { resolve } from 'node:path'
import { chromium, expect, test, type BrowserContext, type Worker } from '@playwright/test'
import { openPopup, readTabState, type TabState } from './open-popup'

interface SentNotification {
  title: string
  message: string
}

// Seule partie de l'API Chrome utilisée ici, exécutée dans le service worker
declare const chrome: {
  notifications: { create(options: SentNotification): void }
}
declare const globalThis: { sentNotifications: SentNotification[] }

const EXTENSION = resolve(__dirname, '../apps/plugin/dist')
const EMAIL = 'jean.test@example.com'

let site: Server
let siteUrl: string
let context: BrowserContext
let worker: Worker

test.beforeAll(async () => {
  site = createServer((_, response) => {
    response.setHeader('Content-Type', 'text/html; charset=utf-8')
    response.end(`<h1>Boutique</h1>
      <script>setTimeout(() => fetch('https://pixel.facebook.com/tr?email=${encodeURIComponent(EMAIL)}'), 500)</script>`)
  })
  await new Promise<void>((ready) => site.listen(0, ready))
  siteUrl = `http://localhost:${(site.address() as AddressInfo).port}`

  context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    args: [
      `--disable-extensions-except=${EXTENSION}`,
      `--load-extension=${EXTENSION}`,
      // Tout est redirigé vers la machine locale : rien ne part chez Facebook
      '--host-resolver-rules=MAP * 127.0.0.1, EXCLUDE localhost',
    ],
  })
  worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
  // Note chaque notification demandée à Chrome, sans l'empêcher
  await worker.evaluate(() => {
    const create = chrome.notifications.create.bind(chrome.notifications)
    globalThis.sentNotifications = []
    chrome.notifications.create = (options) => {
      globalThis.sentNotifications.push(options)
      create(options)
    }
  })
})

test.afterAll(async () => {
  await context.close()
  site.close()
})

test('un e-mail envoyé à un tracker connu le nomme, dans la notification et dans les flux', async () => {
  const page = context.pages()[0] ?? await context.newPage()
  let visited: TabState | undefined
  // Juste après son démarrage, l'extension charge encore ses listes de trackers : on recharge la page au besoin
  await expect(async () => {
    await page.goto(siteUrl)
    await expect.poll(async () => {
      visited = await readTabState(worker)
      return visited?.domain === 'localhost' ? [visited.piis.length, visited.trackers.length] : null
    }, { timeout: 3000 }).toEqual([1, 1])
  }).toPass()

  const sent = await worker.evaluate(() => globalThis.sentNotifications)
  expect(sent).toEqual([
    expect.objectContaining({
      title: 'Facebook Pixel a reçu votre adresse e-mail',
      message: 'Réseaux sociaux · pendant votre visite sur localhost',
    }),
  ])

  const popup = await openPopup(context, worker, visited)
  await popup.getByRole('button', { name: 'Voir les flux' }).click()

  await expect(popup.getByText('Facebook Pixel', { exact: true }).first()).toBeVisible()
  await expect(popup.getByText('Réseaux sociaux', { exact: true })).toBeVisible()
  await expect(popup.getByText('Signale à Facebook ce que vous faites ici pour vous montrer des publicités')).toBeVisible()
  await expect(popup.locator('body')).toContainText('je••••@example.com')
  await expect(popup.locator('body')).not.toContainText(EMAIL)
})
