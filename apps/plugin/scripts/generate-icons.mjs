// Refait les icônes de l'extension (shield-16, 48 et 128) à partir de public/icons/logo.svg.
// À relancer quand le logo change : pnpm --filter @trackshield/plugin icons
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const ICONS = resolve(dirname(fileURLToPath(import.meta.url)), '../public/icons')
const SIZES = [16, 48, 128]
const logo = readFileSync(resolve(ICONS, 'logo.svg'), 'utf8')

const browser = await chromium.launch()
try {
  for (const size of SIZES) {
    const page = await browser.newPage({ viewport: { width: size, height: size } })
    await page.setContent(
      `<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${logo}`,
    )
    // Fond transparent : les coins arrondis du logo restent transparents
    writeFileSync(resolve(ICONS, `shield-${size}.png`), await page.screenshot({ omitBackground: true }))
    await page.close()
  }
} finally {
  await browser.close()
}
