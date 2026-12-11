import type { PiiType } from '@trackshield/shared-types'

export interface KnownParamEntry {
  label: string
  description: string
  type: PiiType
}

/**
 * Parametres URL documentes publiquement dont la nature et la finalite
 * sont certaines - aucune heuristique necessaire.
 */
export const KNOWN_PARAMS: Record<string, KnownParamEntry> = {
  // --- Facebook / Meta ---
  fbclid: {
    label: 'Identifiant de clic Facebook',
    description: 'Facebook sait que vous avez cliqué sur une publicité et peut relier cette visite à votre profil.',
    type: 'ID_PUB',
  },
  _fbp: {
    label: 'Identifiant Facebook Pixel',
    description: 'Facebook suit votre navigation sur ce site et peut vous reconnaître à la prochaine visite.',
    type: 'ID_PUB',
  },
  _fbc: {
    label: 'Identifiant de clic Facebook',
    description: 'Facebook relie la publicité sur laquelle vous avez cliqué à cette visite.',
    type: 'ID_PUB',
  },

  // --- Google ---
  gclid: {
    label: 'Identifiant de clic Google Ads',
    description: 'Google sait que vous avez cliqué sur une de ses publicités et peut relier cette visite à votre compte.',
    type: 'ID_PUB',
  },
  _ga: {
    label: 'Identifiant visiteur Google Analytics',
    description: 'Google vous reconnaît comme un même visiteur et suit votre parcours sur ce site.',
    type: 'COMPORTEMENT',
  },
  _gid: {
    label: 'Identifiant de session Google Analytics',
    description: 'Google suit votre visite en cours sur ce site.',
    type: 'COMPORTEMENT',
  },

  // --- TikTok ---
  ttclid: {
    label: 'Identifiant de clic TikTok',
    description: 'TikTok sait que vous avez cliqué sur une publicité et peut relier cette visite à votre compte.',
    type: 'ID_PUB',
  },
  _ttp: {
    label: 'Identifiant TikTok Pixel',
    description: 'TikTok suit votre navigation sur ce site pour mesurer ses publicités.',
    type: 'ID_PUB',
  },

  // --- Microsoft ---
  msclkid: {
    label: 'Identifiant de clic Microsoft Ads',
    description: 'Microsoft sait que vous avez cliqué sur une de ses publicités.',
    type: 'ID_PUB',
  },

  // --- Campagnes marketing (paramètres utm) ---
  utm_source: {
    label: "D'où vient votre visite",
    description: 'Newsletter, réseau social ou publicité : le site note ce qui vous a amené.',
    type: 'COMPORTEMENT',
  },
  utm_medium: {
    label: 'Par quel moyen vous êtes venu',
    description: 'E-mail, publicité payante ou réseau social.',
    type: 'COMPORTEMENT',
  },
  utm_campaign: {
    label: 'La campagne qui vous a amené',
    description: "L'opération publicitaire à l'origine de votre visite.",
    type: 'COMPORTEMENT',
  },
  utm_content: {
    label: 'Le lien que vous avez cliqué',
    description: 'Quelle version de la publicité ou quel lien vous a amené.',
    type: 'COMPORTEMENT',
  },
  utm_term: {
    label: 'Le mot que vous avez cherché',
    description: 'La recherche qui a fait apparaître la publicité que vous avez suivie.',
    type: 'COMPORTEMENT',
  },

  // --- Mailchimp ---
  mc_eid: {
    label: 'Identifiant de votre adresse e-mail',
    description: "L'expéditeur de la newsletter sait que c'est vous qui avez cliqué.",
    type: 'ID_PUB',
  },
}
