import { expect, type BrowserContext, type Page, type Worker } from '@playwright/test'

// Seule partie de l'API Chrome utilisée ici, exécutée dans le service worker
declare const chrome: {
  storage: {
    local: {
      get(key: string): Promise<Record<string, unknown>>
      set(items: Record<string, unknown>): Promise<void>
    }
  }
}

export interface TabState {
  domain: string | null
  trackers: Array<{ domain: string; displayName?: string }>
  piis: Array<{ type: string; maskedValue: string; destination: string; source?: string; label?: string }>
}

export function readTabState(worker: Worker): Promise<TabState | undefined> {
  return worker.evaluate(async () => (await chrome.storage.local.get('tabState'))['tabState'] as TabState | undefined)
}

/** Ouvre le popup dans un onglet, avec ce que l'extension a détecté sur la page visitée. */
export async function openPopup(context: BrowserContext, worker: Worker, visited: TabState | undefined): Promise<Page> {
  const popup = await context.newPage()
  await popup.goto(`chrome-extension://${new URL(worker.url()).host}/src/popup/popup.html`)

  // Le popup charge des polices Google (BUG-010), comptées comme trackers de cet onglet.
  // On les charge toutes maintenant, sinon elles écrasent l'état restauré en cours de test.
  await popup.evaluate(async () => {
    await Promise.allSettled(Array.from(document.fonts, (font) => font.load()))
  })

  // Ouvert dans un onglet, le popup écrase l'état de la page visitée : on attend, puis on le restaure
  await expect.poll(async () => (await readTabState(worker))?.domain).not.toBe('localhost')
  await worker.evaluate((tabState) => chrome.storage.local.set({ tabState }), visited)
  return popup
}
