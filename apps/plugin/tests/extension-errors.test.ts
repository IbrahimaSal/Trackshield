import { describe, it, expect, vi, afterEach } from 'vitest'
import { BadgeManager } from '../src/background/badge-manager.js'

// Une erreur non rattrapée fait apparaître le bouton « Erreurs » dans chrome://extensions

const settle = (): Promise<void> => new Promise((done) => setTimeout(done, 0))

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Onglet fermé pendant que ses requêtes sont encore traitées', () => {
  it('ne laisse aucune erreur quand Chrome ne trouve plus l’onglet', async () => {
    const gone = vi.fn(async () => { throw new Error('No tab with id: 1.') })
    vi.stubGlobal('chrome', {
      action: { setBadgeText: gone, setBadgeBackgroundColor: gone },
      tabs: { query: vi.fn(async () => []) },
      storage: { local: { set: vi.fn(async () => {}) } },
    })
    const unhandled: unknown[] = []
    const record = (reason: unknown): void => { unhandled.push(reason) }
    process.on('unhandledRejection', record)

    const badge = new BadgeManager()
    badge.update(1, { piis: [], tracker: null })
    badge.reset(1)
    badge.refresh(1)
    await settle()

    process.off('unhandledRejection', record)
    expect(gone).toHaveBeenCalled()
    expect(unhandled).toEqual([])
  })
})

describe('Page ouverte avant un rechargement de l’extension', () => {
  const send = vi.fn(async (_message: unknown) => {})

  /** Charge le script de page, et rend ce que Chrome lui laisse voir pour pouvoir le retirer. */
  async function loadContentScript(): Promise<{ runtime: unknown }> {
    document.body.innerHTML = '<input type="email" name="email">'
    const chrome: { runtime: unknown } = { runtime: { id: 'extension', sendMessage: send } }
    vi.stubGlobal('chrome', chrome)
    vi.resetModules()
    await import('../src/content/form-observer.js')
    return chrome
  }

  function typeInField(): string[] {
    const errors: string[] = []
    const record = (event: ErrorEvent): void => {
      errors.push(event.message)
      event.preventDefault()
    }
    window.addEventListener('error', record)
    document.querySelector('input')!.dispatchEvent(new Event('change'))
    window.removeEventListener('error', record)
    return errors
  }

  it('transmet la saisie tant que l’extension est là', async () => {
    await loadContentScript()

    expect(typeInField()).toEqual([])
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ kind: 'form-pii-detected', piiType: 'EMAIL' }))
  })

  it.each([
    ['chrome.runtime a disparu', undefined],
    ['il ne reste qu’un runtime sans identifiant', {
      sendMessage: () => { throw new Error('Extension context invalidated.') },
    }],
  ])('saisir dans un champ ne provoque aucune erreur quand %s', async (_, leftover) => {
    const chrome = await loadContentScript()
    chrome.runtime = leftover

    expect(typeInField()).toEqual([])
  })
})
