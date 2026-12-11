import { expect, test } from '@playwright/test'
import { launchExtension, type Extension } from './extension'

let extension: Extension

test.beforeAll(async () => {
  extension = await launchExtension()
})

test.afterAll(async () => {
  await extension.context.close()
})

test('ouvrir le popup ne contacte aucun tiers, et ses polices viennent de l’extension', async () => {
  const popup = await extension.context.newPage()
  const external: string[] = []
  popup.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol.startsWith('http') && url.hostname !== 'localhost') external.push(url.hostname)
  })

  await popup.goto(`chrome-extension://${new URL(extension.worker.url()).host}/src/popup/popup.html`)
  const loadedFaces = await popup.evaluate(async () => {
    const fonts = ['400 12px "DM Sans"', '600 12px "DM Sans"', '400 12px "DM Mono"']
    return Promise.all(fonts.map(async (font) => (await document.fonts.load(font).catch(() => [])).length))
  })
  await popup.waitForLoadState('networkidle')

  expect(external).toEqual([])
  expect(loadedFaces.every((count) => count > 0)).toBe(true)
})
