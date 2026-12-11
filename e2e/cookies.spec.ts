import { expect, test } from '@playwright/test'
import { launchExtension, serve, servePage, visitUntil, type Extension, type LocalServer } from './extension'

const COOKIE_VALUE = 'fb.1.123456789.987654321'

let extension: Extension
let tracker: LocalServer
let site: LocalServer

test.beforeAll(async () => {
  tracker = await serve((_, response) => response.end(), { secure: true })
  site = await servePage(`<h1>Boutique</h1>
    <script>setTimeout(() => { new Image().src = 'https://pixel.facebook.com:${tracker.port}/tr' }, 500)</script>`)
  extension = await launchExtension()
  // Cookie tiers, tel que Facebook l'aurait déposé lors d'une visite précédente
  await extension.context.addCookies([
    { name: '_fbp', value: COOKIE_VALUE, domain: '.facebook.com', path: '/', secure: true, sameSite: 'None' },
  ])
})

test.afterAll(async () => {
  await extension.context.close()
  tracker.close()
  site.close()
})

test('un cookie tiers connu envoyé à un tracker est détecté et masqué', async () => {
  const state = await visitUntil(extension, `http://localhost:${site.port}`, ({ piis }) =>
    piis.some((pii) => pii.source === 'cookie'))

  expect(state.piis.find((pii) => pii.source === 'cookie')).toMatchObject({
    label: 'Identifiant Facebook Pixel',
    destination: 'pixel.facebook.com',
  })
  expect(JSON.stringify(state)).not.toContain(COOKIE_VALUE)
})
