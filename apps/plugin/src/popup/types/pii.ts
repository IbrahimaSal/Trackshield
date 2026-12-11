import type { PiiDetection, PiiType } from '@trackshield/shared-types'
import type { Severity } from './severity.js'

export const PII_SEVERITY: Record<PiiType, Severity> = {
  TEL: 'danger',
  EMAIL: 'warn',
  COMPORTEMENT: 'info',
  ID_PUB: 'info',
  DEVICE: 'fingerprint',
  LOC: 'warn',
}

/** Mot affiché sur l'étiquette de type. */
export const PII_LABELS: Record<PiiType, string> = {
  TEL: 'Téléphone',
  EMAIL: 'E-mail',
  COMPORTEMENT: 'Navigation',
  ID_PUB: 'Identifiant',
  DEVICE: 'Appareil',
  LOC: 'Position',
}

const PII_NAMES: Record<PiiType, string> = {
  TEL: 'Votre numéro de téléphone',
  EMAIL: 'Votre adresse e-mail',
  COMPORTEMENT: 'Votre navigation',
  ID_PUB: 'Identifiant publicitaire',
  DEVICE: 'Votre appareil',
  LOC: 'Votre localisation',
}

/** Ce qu'est la donnée, en clair : son libellé précis s'il est connu, sinon le nom de son type. */
export function piiName(pii: Pick<PiiDetection, 'type' | 'label'>): string {
  return pii.label ?? PII_NAMES[pii.type]
}
