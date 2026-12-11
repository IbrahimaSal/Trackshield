import type { DeclaredUses } from '@trackshield/shared-types'

// Uniquement ce que l'entreprise écrit elle-même, jamais une supposition. Relevé le 2026-12-11 sur :
// Google : https://policies.google.com/technologies/cookies?hl=fr
// Meta : https://developers.facebook.com/docs/marketing-api/conversions-api/parameters/fbp-and-fbc

const META_CLICK: DeclaredUses = {
  company: 'Meta',
  uses: [
    'retenir que vous avez cliqué sur une publicité',
    'attribuer à cette publicité ce que vous faites ensuite',
    'ajuster les publicités suivantes',
  ],
}

/** Par nom de cookie ou de paramètre d'adresse. */
const DECLARED_USES: Record<string, DeclaredUses> = {
  NID: {
    company: 'Google',
    uses: [
      'retenir votre langue',
      'retenir le nombre de résultats affichés par page',
      'retenir votre filtre SafeSearch (contenus pour adultes)',
      'choisir vos publicités, si vous n’êtes pas connecté',
    ],
  },
  IDE: {
    company: 'Google',
    uses: [
      'vous montrer des publicités Google sur des sites qui ne sont pas à Google',
      'adapter ces publicités à vous, si la personnalisation est activée',
    ],
  },
  DSID: {
    company: 'Google',
    uses: [
      'vous reconnaître sur des sites qui ne sont pas à Google, si vous êtes connecté à votre compte',
      'y respecter vos réglages de publicité',
    ],
  },
  _ga: { company: 'Google', uses: ['vous distinguer des autres visiteurs du site'] },
  _fbp: { company: 'Meta', uses: ['vous désigner par un numéro unique sur ce site'] },
  _fbc: META_CLICK,
  fbclid: META_CLICK,
}

/** À étaler dans une détection : rien quand l'usage n'est pas documenté. */
export function declaredUsesOf(name: string): { declaredUses?: DeclaredUses } {
  const declaredUses = Object.hasOwn(DECLARED_USES, name) ? DECLARED_USES[name] : undefined
  return declaredUses ? { declaredUses } : {}
}
