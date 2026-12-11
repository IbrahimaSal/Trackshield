import type { PiiDetection } from '@trackshield/shared-types'
import { isSameSite } from '../../shared/same-site.js'

export interface Recipient {
  /** Nom de l'entreprise, ou l'adresse quand elle est inconnue ou qu'il s'agit du site visité */
  name: string
  addresses: string[]
}

/** Une donnée, et tous ceux qui l'ont reçue. */
export interface PiiLineData {
  key: string
  pii: PiiDetection
  count: number
  recipients: Recipient[]
  /** Numéro affiché quand une autre valeur, différente, se lirait exactement pareil */
  variant: number | undefined
}

export interface PiiGroup {
  title: string
  /** Vrai quand les destinataires sont le site visité lui-même */
  ownSite: boolean
  lines: PiiLineData[]
}

/** Ce qui se lit sur une ligne repliée. */
function lookOf(pii: PiiDetection): string {
  return `${pii.type}|${pii.label ?? ''}|${pii.maskedValue}`
}

/** Ce qui fait que deux détections sont la même donnée, quel que soit le destinataire. */
export function dataKey(pii: PiiDetection): string {
  return `${lookOf(pii)}|${pii.valueId ?? ''}`
}

/** Les valeurs différentes qui se lisent pareil reçoivent un numéro, le même dans les deux groupes. */
function numberLookalikes(detections: PiiDetection[]): Map<string, number> {
  const byLook = new Map<string, Set<string>>()
  for (const pii of detections) {
    byLook.set(lookOf(pii), (byLook.get(lookOf(pii)) ?? new Set<string>()).add(dataKey(pii)))
  }
  const numbers = new Map<string, number>()
  for (const keys of byLook.values()) {
    if (keys.size > 1) Array.from(keys).forEach((key, i) => numbers.set(key, i + 1))
  }
  return numbers
}

interface Received {
  named: boolean
  count: number
  addresses: Set<string>
}

function toLines(detections: PiiDetection[], ownSite: boolean, numbers: Map<string, number>): PiiLineData[] {
  const lines = new Map<string, { pii: PiiDetection; count: number; recipients: Map<string, Received> }>()
  for (const pii of detections) {
    const key = dataKey(pii)
    const line = lines.get(key) ?? { pii, count: 0, recipients: new Map<string, Received>() }
    lines.set(key, line)
    line.count++
    // Pour le site visité c'est l'adresse qui parle, ailleurs le nom de l'entreprise
    const company = ownSite ? undefined : pii.destinationName
    const name = company ?? pii.destination
    const recipient = line.recipients.get(name) ?? { named: company !== undefined, count: 0, addresses: new Set<string>() }
    line.recipients.set(name, recipient)
    recipient.count++
    recipient.addresses.add(pii.destination)
  }
  return Array.from(lines, ([key, { pii, count, recipients }]) => ({
    key,
    pii,
    count,
    variant: numbers.get(key),
    recipients: Array.from(recipients)
      // Les entreprises connues d'abord, puis les plus fréquentes
      .sort(([, a], [, b]) => Number(b.named) - Number(a.named) || b.count - a.count)
      .map(([name, { addresses }]) => ({ name, addresses: Array.from(addresses) })),
  })).sort((a, b) => b.count - a.count)
}

/** « Google Ads (ad.doubleclick.net) », ou l'adresse seule quand c'est son seul nom. */
export function recipientDetail({ name, addresses }: Recipient): string {
  return addresses.join() === name ? name : `${name} (${addresses.join(', ')})`
}

/** Le nombre de données annoncé partout : une par ligne affichée. */
export function countData(detections: PiiDetection[], siteDomain: string | null): number {
  return groupPiis(detections, siteDomain).reduce((total, group) => total + group.lines.length, 0)
}

/** Une ligne par donnée, rangée selon qu'elle reste chez le site visité ou part ailleurs. */
export function groupPiis(detections: PiiDetection[], siteDomain: string | null): PiiGroup[] {
  const isOwnSite = (pii: PiiDetection): boolean => siteDomain !== null && isSameSite(pii.destination, siteDomain)
  const numbers = numberLookalikes(detections)
  const others = detections.filter((pii) => !isOwnSite(pii))
  return [
    { title: 'Collecté par ce site', ownSite: true, lines: toLines(detections.filter(isOwnSite), true, numbers) },
    { title: "Envoyé à d'autres entreprises", ownSite: false, lines: toLines(others, false, numbers) },
  ].filter((group) => group.lines.length > 0)
}
