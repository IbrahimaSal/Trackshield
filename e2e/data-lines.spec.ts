import { expect, test } from '@playwright/test'
import { launchExtension, serve, visitUntil, type Extension, type LocalServer } from './extension'
import { openPopup, type TabState } from './open-popup'

// Seule partie de l'API Chrome utilisée ici, exécutée dans le service worker
declare const chrome: {
  storage: {
    local: {
      set(items: Record<string, unknown>): Promise<void>
    }
  }
}

const SITE = 'www.boutique-exemple.fr'
const SECOND_ADDRESS = 'mesure.boutique-exemple.fr'
const COOKIE_VALUE = '511=AbCdEfGhIjKlMnOpQrStUvWx'
const EMAIL = 'jean.test@example.com'

const PAGE = `<h1>Boutique</h1>
  <script>setTimeout(() => {
    const send = (host, path) => { new Image().src = 'https://' + host + ':' + location.port + path }
    send('${SITE}', '/mesure')
    send('${SECOND_ADDRESS}', '/mesure')
    send('pixel.facebook.com', '/tr?email=${encodeURIComponent(EMAIL)}')
  }, 500)</script>`

let extension: Extension
let server: LocalServer
let visited: TabState

test.beforeAll(async () => {
  // Un seul serveur joue le site, sa deuxième adresse et le tracker
  server = await serve((request, response) => {
    response.setHeader('Content-Type', 'text/html; charset=utf-8')
    response.end(request.url === '/' ? PAGE : '')
  }, { secure: true })
  extension = await launchExtension()
  await extension.worker.evaluate(() => chrome.storage.local.set({ analyzerUrl: 'http://localhost:8100' }))
  // Le cookie Google, rendu aux deux adresses du site
  await extension.context.addCookies([
    { name: 'NID', value: COOKIE_VALUE, domain: '.boutique-exemple.fr', path: '/', secure: true, sameSite: 'None' },
  ])
  visited = await visitUntil(extension, `https://${SITE}:${server.port}/`, ({ piis }) =>
    [SITE, SECOND_ADDRESS].every((host) => piis.some((pii) => pii.source === 'cookie' && pii.destination === host))
    && piis.some((pii) => pii.type === 'EMAIL'))
})

test.afterAll(async () => {
  await extension.context.close()
  server.close()
})

test('le popup montre une ligne par donnée, rangée selon qui la reçoit, et détaille au clic', async () => {
  const popup = await openPopup(extension.context, extension.worker, visited)
  const own = popup.getByRole('region', { name: 'Collecté par ce site' })
  const others = popup.getByRole('region', { name: "Envoyé à d'autres entreprises" })

  await expect(popup.getByText('2 données exposées')).toBeVisible()
  await expect(own.getByRole('button')).toHaveCount(1)
  await expect(own.getByRole('button')).toContainText('Réglages et publicité Google')
  await expect(others.getByRole('button')).toHaveCount(1)
  await expect(others.getByRole('button')).toContainText('Votre adresse e-mail')
  await expect(others.getByRole('button')).toContainText('envoyé à Facebook Pixel')

  const use = own.getByText('retenir votre langue')
  await expect(use).toBeHidden()
  await own.getByRole('button').click()
  await expect(use).toBeVisible()
  const recipients = own.getByRole('list', { name: 'Destinataires' }).getByRole('listitem')
  await expect(recipients).toHaveCount(2)
  await expect(recipients.filter({ hasText: SITE })).toHaveCount(1)
  await expect(recipients.filter({ hasText: SECOND_ADDRESS })).toHaveCount(1)
  await own.getByRole('button').click()
  await expect(use).toBeHidden()

  await expect(popup.locator('body')).not.toContainText(EMAIL)
  await expect(popup.locator('body')).not.toContainText(COOKIE_VALUE)
  await popup.close()
})

test('le rapport montre les mêmes lignes', async () => {
  const popup = await openPopup(extension.context, extension.worker, visited)

  await popup.getByRole('button', { name: 'Rapport', exact: true }).click()
  await popup.getByRole('button', { name: 'Générer le rapport' }).click()

  const cookie = popup.getByRole('button', { name: /Réglages et publicité Google/ })
  await expect(cookie).toHaveCount(1)
  await expect(cookie).toContainText('collecté par')
  await expect(cookie).toContainText(SITE)
  await expect(cookie).toContainText(SECOND_ADDRESS)
  const email = popup.getByRole('button', { name: /Votre adresse e-mail/ })
  await expect(email).toHaveCount(1)
  await expect(email).toContainText('envoyé à Facebook Pixel')

  await expect(popup.locator('body')).not.toContainText(EMAIL)
  await expect(popup.locator('body')).not.toContainText(COOKIE_VALUE)
  await popup.close()
})
