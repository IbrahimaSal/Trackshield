import { expect, test } from '@playwright/test'
import { launchExtension, serve, servePage, visitUntil, type Extension, type LocalServer } from './extension'
import { openPopup } from './open-popup'

// Formes relevées sur lemonde.fr : le choix sur les cookies, la page de provenance et un identifiant
const CONSENT = 'CQvEGIAQvEGIAAKAxAFRDXFsAP'
const ARRIVAL = 'external'
const OUTBRAIN_ID = '3b9f1c2a-7d44-4e1a'

let extension: Extension
let tracker: LocalServer
let site: LocalServer

test.beforeAll(async () => {
  tracker = await serve((_, response) => response.end(), { secure: true })
  // La page range tout dans le navigateur, puis envoie tout à une régie
  site = await servePage(`<h1>Journal</h1>
    <script>
      document.cookie = 'euconsent-v2=${CONSENT}'
      localStorage.setItem('copie_du_choix', '${CONSENT}')
      localStorage.setItem('_cb_svref', '${ARRIVAL}')
      localStorage.setItem('OB-USER-TOKEN', '${OUTBRAIN_ID}')
      setTimeout(() => {
        new Image().src = 'https://regie.example:${tracker.port}/mesure?a=${CONSENT}&b=${ARRIVAL}&c=${OUTBRAIN_ID}'
      }, 500)
    </script>`)
  extension = await launchExtension()
})

test.afterAll(async () => {
  await extension.context.close()
  tracker.close()
  site.close()
})

test('parmi les valeurs gardées dans le navigateur, seul l’identifiant est une donnée exposée', async () => {
  const visited = await visitUntil(extension, `http://localhost:${site.port}`, ({ piis }) =>
    piis.some((pii) => pii.label === 'Identifiant Outbrain'))

  const popup = await openPopup(extension.context, extension.worker, visited)

  await expect(popup.getByText('1 donnée exposée')).toBeVisible()
  const lines = popup.getByRole('region', { name: "Envoyé à d'autres entreprises" }).getByRole('button')
  await expect(lines).toHaveCount(1)
  await expect(lines).toContainText('Identifiant Outbrain')
})
