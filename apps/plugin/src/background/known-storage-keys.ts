import type { DeclaredUses } from '@trackshield/shared-types'
import { KNOWN_COOKIES } from './known-cookies.js'
import { declaredUsesOf } from './declared-uses.js'

export interface DataContext {
  label: string
  description: string
  declaredUses?: DeclaredUses
}

/** Rangées dans le navigateur et transmises, ces valeurs ne désignent pourtant personne. */
const NOT_IDENTIFIERS = new Set([
  'euconsent-v2', // le choix fait sur le bandeau de cookies, au format commun des publicitaires
  'OB-CNSNT-2', // le même choix, recopié par Outbrain
  '_cb_svref', // la page d'où vient le visiteur, notée par Chartbeat
])

/** Valeurs que les sites rangent dans le navigateur, reconnues à leur nom. */
const KNOWN_STORAGE_KEYS: Record<string, DataContext> = {
  _pin_unauth: {
    label: 'Identifiant Pinterest',
    description: "Pinterest vous reconnaît d'un site à l'autre, même sans compte.",
  },
  _cb: {
    label: 'Identifiant Chartbeat',
    description: 'Chartbeat reconnaît votre navigateur pour mesurer ce que vous lisez.',
  },
  'OB-USER-TOKEN': {
    label: 'Identifiant Outbrain',
    description: "Outbrain vous reconnaît pour choisir les articles sponsorisés qu'il vous montre.",
  },
  __spdt: {
    label: 'Identifiant Spotify',
    description: 'Spotify reconnaît votre navigateur pour mesurer ses publicités.',
  },
  'taboola global:user-id': {
    label: 'Identifiant Taboola',
    description: "Un numéro de l'entreprise de publicité Taboola, qui peut servir à vous reconnaître.",
  },
  // Criteo ne publie pas ce nom, attribution reprise d'un référentiel tiers :
  // https://freestarhelp.zendesk.com/hc/en-us/articles/38514927846676-Cookie-Knowledge-Base
  cto_bidid: {
    label: 'Identifiant Criteo',
    description: "Un numéro de l'entreprise de publicité Criteo, qui peut servir à vous reconnaître.",
  },
}

/** Les noms propres à un site, comme lbc_user_id, disent parfois qu'ils désignent la personne. */
const USER_NUMBER_KEY = /(user|visitor)[-_]?id(?![a-z])/i

const USER_NUMBER: DataContext = {
  label: 'Numéro que ce site vous a attribué',
  description: 'Un numéro qui vous désigne et peut servir à vous reconnaître.',
}

const UNKNOWN: DataContext = {
  label: 'Code gardé dans votre navigateur',
  description: "Ce site l'a rangé chez vous et le transmet. Il peut servir à vous reconnaître.",
}

/** La clé arrive précédée de son emplacement : « ls: » (stockage local) ou « ck: » (cookie). */
function nameOf(key: string): string {
  return key.replace(/^(ls|ck):/, '')
}

export function isIdentifierKey(key: string): boolean {
  return !NOT_IDENTIFIERS.has(nameOf(key))
}

/** Vrai quand le nom, connu ou parlant, dit que la valeur désigne la personne. */
export function namesAPerson(key: string): boolean {
  return describeStoredValue(key) !== UNKNOWN
}

export function describeStoredValue(key: string): DataContext {
  const name = nameOf(key)
  const cookie = Object.hasOwn(KNOWN_COOKIES, name) ? KNOWN_COOKIES[name] : undefined
  if (cookie) return { label: cookie.label, description: cookie.description, ...declaredUsesOf(name) }
  const known = Object.hasOwn(KNOWN_STORAGE_KEYS, name) ? KNOWN_STORAGE_KEYS[name] : undefined
  return known ?? (USER_NUMBER_KEY.test(name) ? USER_NUMBER : UNKNOWN)
}
