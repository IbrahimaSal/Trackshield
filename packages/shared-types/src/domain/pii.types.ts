import type { TrackerCategory } from './tracker.types.js'

export type PiiType =
  | 'TEL'
  | 'EMAIL'
  | 'COMPORTEMENT'
  | 'ID_PUB'
  | 'DEVICE'
  | 'LOC'

/** Ce qu'une entreprise écrit elle-même faire d'une donnée */
export interface DeclaredUses {
  company: string
  uses: string[]
}

export interface PiiDetection {
  type: PiiType
  maskedValue: string
  destination: string
  /** Nom commercial du destinataire, absent s'il n'est pas dans le référentiel */
  destinationName?: string
  destinationCategory?: TrackerCategory
  timestamp: number
  /** Niveau de certitude : 'high' = paramètre connu documenté, 'low' = regex heuristique (défaut) */
  certainty?: 'high' | 'low'
  /** Source de la détection : 'form' = valeur saisie par l'user, 'url' = paramètre connu, absent = regex */
  source?: 'form' | 'url' | 'storage' | 'cookie'
  /** Cookies connus uniquement : entreprise qui a déposé le cookie, et à quoi il sert */
  owner?: string
  category?: TrackerCategory
  /** Label humain lisible (ex: "Identifiant de clic Google Ads") */
  label?: string
  /** Description de l'impact pour l'utilisateur */
  description?: string
  /** Absent quand l'usage n'est pas documenté par l'entreprise */
  declaredUses?: DeclaredUses
  /** Vrai quand la description dit tout, comme pour un choix sur les cookies : ce n'est pas un code opaque */
  selfExplanatory?: boolean
  /** Numéro distinguant deux valeurs qui se ressemblent une fois masquées. Ne dit rien de la valeur */
  valueId?: number
}
