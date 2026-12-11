import type { PiiDetection } from '@trackshield/shared-types'

const PII_LABELS: Record<string, string> = {
  TEL: 'numéro de téléphone',
  EMAIL: 'adresse email',
  LOC: 'localisation',
  DEVICE: 'empreinte appareil',
  ID_PUB: 'identifiant publicitaire',
  COMPORTEMENT: 'données de navigation',
}

/**
 * Détections déjà notifiées, gardées le temps de la session navigateur.
 * Chrome arrête le service worker inactif : la mémoire seule ne suffirait pas.
 */
const NOTIFIED_KEY = 'notifiedPiis'

export class NotificationManager {
  private notified: Promise<Set<string>> | null = null

  /** Notifie une seule fois chaque couple (donnée masquée, destinataire). */
  async notify(piis: PiiDetection[]): Promise<void> {
    if (piis.length === 0) return
    const notified = await this.loadNotified()
    const before = notified.size

    for (const pii of piis) {
      const key = `${pii.type}|${pii.maskedValue}|${pii.destination}`
      if (notified.has(key)) continue
      notified.add(key)
      this.show(pii)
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

  private show(pii: PiiDetection): void {
    const label = PII_LABELS[pii.type] ?? pii.type
    chrome.notifications.create({
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/shield-48.png'),
      title: `Votre ${label} vient d'être partagé`,
      message: `Envoyé à ${pii.destination} — cliquez pour en savoir plus`,
      priority: 2,
    })
  }
}
