import { expect, test } from '@playwright/test'
import { launchExtension, servePage, visitUntil, type Extension, type LocalServer } from './extension'
import { openPopup } from './open-popup'

const EMAIL = 'jean.test@example.com'
const PHONE = '0612345678'

let extension: Extension
let site: LocalServer

test.beforeAll(async () => {
  site = await servePage(`<h1>Formulaire de contact</h1>
    <script>setTimeout(() => fetch('/collecte?email=${encodeURIComponent(EMAIL)}&tel=${PHONE}&lat=48.8566&lng=2.3522'), 500)</script>`)
  extension = await launchExtension()
})

test.afterAll(async () => {
  await extension.context.close()
  site.close()
})

test('chaque donnée transmise est expliquée dans les flux, sans valeur en clair', async () => {
  const visited = await visitUntil(extension, `http://localhost:${site.port}`, ({ piis }) => piis.length === 3)
  const popup = await openPopup(extension.context, extension.worker, visited)
  await popup.getByRole('button', { name: 'Voir les flux' }).click()

  for (const [label, impact] of [
    ['Votre adresse e-mail', "Permet de vous identifier sur d'autres sites"],
    ['Votre numéro de téléphone', 'Peut être utilisé pour vous contacter par SMS'],
    ['Votre localisation', 'Votre position géographique est transmise'],
  ]) {
    await expect(popup.getByText(label!, { exact: true })).toBeVisible()
    await expect(popup.getByText(impact!)).toBeVisible()
  }
  await expect(popup.locator('body')).not.toContainText(EMAIL)
  await expect(popup.locator('body')).not.toContainText(PHONE)
})
