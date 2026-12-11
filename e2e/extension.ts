import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer as createHttpServer, type RequestListener } from 'node:http'
import { createServer as createHttpsServer } from 'node:https'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { chromium, expect, type BrowserContext, type Page, type Worker } from '@playwright/test'
import { readTabState, type TabState } from './open-popup'

const EXTENSION = resolve(__dirname, '../apps/plugin/dist')

export interface Extension {
  context: BrowserContext
  worker: Worker
  page: Page
}

/** Un navigateur neuf avec l'extension. Tous les domaines sont redirigés vers la machine locale. */
export async function launchExtension(): Promise<Extension> {
  const context = await chromium.launchPersistentContext('', {
    channel: 'chromium',
    args: [
      `--disable-extensions-except=${EXTENSION}`,
      `--load-extension=${EXTENSION}`,
      '--host-resolver-rules=MAP * 127.0.0.1, EXCLUDE localhost',
      // Les faux trackers HTTPS utilisent un certificat jetable
      '--ignore-certificate-errors',
    ],
  })
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
  const page = context.pages()[0] ?? await context.newPage()
  return { context, worker, page }
}

export interface LocalServer {
  port: number
  close: () => void
}

function selfSignedCertificate(): { key: Buffer; cert: Buffer } {
  const dir = mkdtempSync(join(tmpdir(), 'trackshield-e2e-'))
  const key = join(dir, 'key.pem')
  const cert = join(dir, 'cert.pem')
  execFileSync('openssl', [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=localhost',
    '-keyout', key, '-out', cert,
  ], { stdio: 'ignore' })
  const pair = { key: readFileSync(key), cert: readFileSync(cert) }
  rmSync(dir, { recursive: true })
  return pair
}

export async function serve(handler: RequestListener, { secure = false } = {}): Promise<LocalServer> {
  const server = secure ? createHttpsServer(selfSignedCertificate(), handler) : createHttpServer(handler)
  await new Promise<void>((ready) => server.listen(0, ready))
  return { port: (server.address() as AddressInfo).port, close: () => server.close() }
}

/** Sert la même page HTML à toutes les requêtes. */
export function servePage(html: string): Promise<LocalServer> {
  return serve((_, response) => {
    response.setHeader('Content-Type', 'text/html; charset=utf-8')
    response.end(html)
  })
}

/**
 * Visite une page de localhost jusqu'à ce que l'extension ait vu ce qui est attendu.
 * Juste après son démarrage, elle charge encore ses listes de trackers : on recharge au besoin.
 */
export async function visitUntil(
  { page, worker }: Extension,
  url: string,
  seen: (state: TabState) => boolean,
): Promise<TabState> {
  let state: TabState | undefined
  await expect(async () => {
    await page.goto(url)
    await expect.poll(async () => {
      state = await readTabState(worker)
      return state?.domain === 'localhost' && seen(state)
    }, { timeout: 3000 }).toBe(true)
  }).toPass({ timeout: 20_000 })
  return state!
}
