import { expect, test } from '@playwright/test'
import { launchExtension, serve, servePage, visitUntil, type Extension, type LocalServer } from './extension'
import { openPopup } from './open-popup'

declare const chrome: {
  storage: { local: { set(items: Record<string, unknown>): Promise<void> } }
}

let extension: Extension
let site: LocalServer
let analyzer: LocalServer
// L'analyseur factice répond « A » puis, quand on le lui demande, ne répond plus
let silent = false

test.beforeAll(async () => {
  site = await servePage('<h1>Page sans collecte</h1>')
  analyzer = await serve((_, response) => {
    if (silent) return
    response.setHeader('Content-Type', 'application/json')
    response.end(JSON.stringify({ grade: 'A', score: 100, breakdown: { trackers: 100, pii: 100, cookies: 100, destinations: 100 } }))
  })
  extension = await launchExtension()
  await extension.worker.evaluate(
    (analyzerUrl) => chrome.storage.local.set({ analyzerUrl }),
    `http://localhost:${analyzer.port}`,
  )
})

test.afterAll(async () => {
  await extension.context.close()
  site.close()
  analyzer.close()
})

test('quand les détections changent, l’ancienne note disparaît et la demande sans réponse est abandonnée', async () => {
  const visited = await visitUntil(extension, `http://localhost:${site.port}`, () => true)
  const popup = await openPopup(extension.context, extension.worker, visited)
  await expect(popup.getByText('Score RGPD : A')).toBeVisible()

  silent = true
  const abandoned = popup.waitForEvent('requestfailed', {
    predicate: (request) => request.url().endsWith('/score'),
    timeout: 10_000,
  })
  await extension.worker.evaluate((tabState) => chrome.storage.local.set({ tabState }), {
    ...visited,
    trackers: [{ domain: 'nouveau.example', category: 'analytics', company: 'nouveau', requestCount: 1 }],
  })

  await expect(popup.getByText('Score RGPD : non calculé')).toBeVisible()
  await abandoned
  await expect(popup.getByText('Score RGPD : non calculé')).toBeVisible()
})
