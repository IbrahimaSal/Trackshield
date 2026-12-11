import type { DeclaredUses } from '@trackshield/shared-types'
import { KNOWN_COOKIES } from './known-cookies.js'
import { declaredUsesOf } from './declared-uses.js'

export interface DataContext {
  label: string
  description: string
  declaredUses?: DeclaredUses
  selfExplanatory?: boolean
}

const COOKIE_CHOICE: DataContext = {
  label: 'Votre choix sur les cookies',
  description: 'La trace de ce que vous avez accepté ou refusé sur le bandeau de cookies.',
  selfExplanatory: true,
}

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
  _cb_svref: {
    label: "La page d'où vous venez",
    description: "L'adresse qui vous a amené sur ce site.",
    selfExplanatory: true,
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
  'OB-CNSNT-2': COOKIE_CHOICE,
  'euconsent-v2': COOKIE_CHOICE,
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
export function describeStoredValue(key: string): DataContext {
  const name = key.replace(/^(ls|ck):/, '')
  const cookie = Object.hasOwn(KNOWN_COOKIES, name) ? KNOWN_COOKIES[name] : undefined
  if (cookie) return { label: cookie.label, description: cookie.description, ...declaredUsesOf(name) }
  const known = Object.hasOwn(KNOWN_STORAGE_KEYS, name) ? KNOWN_STORAGE_KEYS[name] : undefined
  return known ?? (USER_NUMBER_KEY.test(name) ? USER_NUMBER : UNKNOWN)
}
