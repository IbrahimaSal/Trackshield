import type { PiiDetection, PiiType } from '@trackshield/shared-types'
import { isSameSite } from '../shared/same-site.js'
import { CATEGORY_LABEL } from '../shared/tracker-category.js'
import { recipientCompany } from './tracker-naming.js'

/** Les seules données qui alertent (spécifications 4.5). Les autres restent visibles dans le popup. */
const ALERT_LABELS: Partial<Record<PiiType, string>> = {
  EMAIL: 'votre adresse e-mail',
  TEL: 'votre numéro de téléphone',
  LOC: 'votre localisation',
}

/**
 * Détections déjà notifiées, gardées le temps de la session navigateur.
 * Chrome arrête le service worker inactif : la mémoire seule ne suffirait pas.
 */
const NOTIFIED_KEY = 'notifiedPiis'

type SourceRequest = Pick<chrome.webRequest.ResourceRequest, 'tabId' | 'parentFrameId' | 'type' | 'initiator'> & {
  /** Donné par Chrome, mais absent des types pour certains évènements */
  documentLifecycle?: string
}

/** Adresse du site visité au départ de la requête, ou null si on ne peut pas la connaître. */
async function visitedHost(request: SourceRequest): Promise<string | null> {
  const { tabId, parentFrameId, type, initiator, documentLifecycle } = request
  try {
    // La page se désigne comme expéditeur, qu'elle envoie une requête, en ouvre une autre ou se ferme.
    // On la reconnaît à son absence de cadre parent : en se fermant, elle perd le numéro de cadre 0
    if (parentFrameId === -1 && initiator && initiator !== 'null') return new URL(initiator).hostname
    // Une page ouverte sans expéditeur (adresse saisie, favori) est elle-même le site visité.
    // Et quand le cadre d'une page qui se ferme envoie, l'onglet affiche déjà la suivante
    if (type === 'main_frame' || documentLifecycle === 'pending_deletion') return null
    // Un cadre intégré désigne son propre domaine : seul l'onglet connaît le site visité
    const { url } = await chrome.tabs.get(tabId)
    return url ? new URL(url).hostname : null
  } catch {
    return null
  }
}

export class NotificationManager {
  private notified: Promise<Set<string>> | null = null

  /**
   * Alerte quand une donnée sensible part vers une autre entreprise que le site visité.
   * Une seule fois pour la même donnée masquée et la même entreprise.
   */
  async notify(piis: PiiDetection[], request: SourceRequest): Promise<void> {
    const sensitive = piis.filter((pii) => ALERT_LABELS[pii.type])
    if (sensitive.length === 0) return
    const site = await visitedHost(request)
    if (!site) return
    const notified = await this.loadNotified()
    const before = notified.size

    for (const pii of sensitive) {
      if (isSameSite(pii.destination, site)) continue
      const key = `${pii.type}|${pii.maskedValue}|${recipientCompany(pii)}`
      if (notified.has(key)) continue
      notified.add(key)
      this.show(pii, site)
    }

    if (notified.size > before) {
      await chrome.storage.session.set({ [NOTIFIED_KEY]: [...notified] })
    }
  }

  private loadNotified(): Promise<Set<string>> {
    this.notified ??= chrome.storage.session
      .get(NOTIFIED_KEY)
      .then((stored) => new Set(stored[NOTIFIED_KEY] as string[] | undefined))
      // Sans cela, une seule erreur de lecture resterait en cache et couperait toutes les notifications
      .catch(() => new Set<string>())
    return this.notified
  }

  private show(pii: PiiDetection, site: string): void {
    const category = CATEGORY_LABEL[pii.destinationCategory ?? 'other']
    chrome.notifications.create({
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/shield-48.png'),
      title: `${pii.destinationName ?? pii.destination} a reçu ${ALERT_LABELS[pii.type]}`,
      message: `${category} · pendant votre visite sur ${site.replace(/^www\./, '')}`,
      priority: 2,
    })
  }
}
