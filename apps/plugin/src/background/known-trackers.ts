import type { TrackerCategory } from '@trackshield/shared-types'

export interface KnownTracker {
  displayName: string
  category: TrackerCategory
  /** Une phrase sans jargon, 100 caractères au plus */
  description: string
  /** Renseignée quand l'entreprise a plusieurs produits ici. Sinon le nom du produit suffit à la désigner */
  company?: string
}

const FACEBOOK_PIXEL: KnownTracker = {
  displayName: 'Facebook Pixel',
  company: 'Facebook',
  category: 'social',
  description: 'Signale à Facebook ce que vous faites ici pour vous montrer des publicités',
}

const OUTBRAIN: KnownTracker = {
  displayName: 'Outbrain',
  category: 'advertising',
  description: 'Vous propose des articles sponsorisés choisis selon vos lectures',
}

const AMPLITUDE: KnownTracker = {
  displayName: 'Amplitude',
  category: 'analytics',
  description: "Analyse la façon dont vous utilisez le site pour l'améliorer",
}

/**
 * Référentiel des trackers fréquents. La clé est un domaine (ses sous-domaines sont couverts),
 * suivi d'un chemin quand le domaine seul ne suffit pas à reconnaître le tracker.
 */
export const KNOWN_TRACKERS: Record<string, KnownTracker> = {
  'doubleclick.net': {
    displayName: 'Google Ads',
    company: 'Google',
    category: 'advertising',
    description: 'Mesure vos actions pour cibler des publicités sur le réseau Google',
  },
  'ad.doubleclick.net': {
    displayName: 'Google Display Ads',
    company: 'Google',
    category: 'advertising',
    description: 'Affiche des images publicitaires de Google et compte vos clics',
  },
  'googlesyndication.com': {
    displayName: 'Google AdSense',
    company: 'Google',
    category: 'advertising',
    description: 'Affiche des publicités choisies par Google selon votre navigation',
  },
  'googleadservices.com': {
    displayName: 'Google Ads Services',
    company: 'Google',
    category: 'advertising',
    description: 'Indique à Google si une publicité vous a conduit à acheter ou à vous inscrire',
  },
  'google-analytics.com': {
    displayName: 'Google Analytics',
    company: 'Google',
    category: 'analytics',
    description: 'Mesure les pages que vous consultez et le temps que vous y passez',
  },
  'googletagmanager.com': {
    displayName: 'Google Tag Manager',
    company: 'Google',
    category: 'analytics',
    description: "Permet au site d'ajouter d'autres outils de suivi, de Google ou d'ailleurs",
  },
  'pixel.facebook.com': FACEBOOK_PIXEL,
  // Adresse appelée par le Pixel sur les sites : www.facebook.com/tr
  'facebook.com/tr': FACEBOOK_PIXEL,
  'connect.facebook.net': {
    displayName: 'Facebook SDK',
    company: 'Facebook',
    category: 'social',
    description: "Relie ce site à Facebook, qui peut ainsi savoir que vous l'avez visité",
  },
  'snap.licdn.com': {
    displayName: 'LinkedIn Insight',
    category: 'social',
    description: 'Indique à LinkedIn que vous avez visité ce site, pour cibler des publicités',
  },
  'analytics.tiktok.com': {
    displayName: 'TikTok Pixel',
    category: 'social',
    description: 'Signale à TikTok ce que vous faites ici pour vous montrer des publicités',
  },
  'sc-static.net': {
    displayName: 'Snapchat Pixel',
    category: 'social',
    description: 'Signale à Snapchat ce que vous faites ici pour vous montrer des publicités',
  },
  'twitter.com/i/adsct': {
    displayName: 'Twitter Pixel',
    company: 'Twitter',
    category: 'social',
    description: 'Signale à Twitter (X) ce que vous faites ici pour vous montrer des publicités',
  },
  't.co': {
    displayName: 'Twitter Analytics',
    company: 'Twitter',
    category: 'social',
    description: 'Compte les clics sur les liens partagés sur Twitter (X)',
  },
  'static.hotjar.com': {
    displayName: 'Hotjar',
    category: 'analytics',
    description: 'Enregistre vos clics et vos défilements pour montrer au site comment vous naviguez',
  },
  'js.intercomcdn.com': {
    displayName: 'Intercom',
    category: 'analytics',
    description: 'Affiche la messagerie du site et garde une trace de vos échanges et de vos visites',
  },
  'cdn.segment.com': {
    displayName: 'Segment',
    category: 'analytics',
    description: "Collecte vos actions sur le site et les redistribue à d'autres entreprises",
  },
  'js.hsforms.net': {
    displayName: 'HubSpot',
    company: 'HubSpot',
    category: 'analytics',
    description: 'Gère les formulaires du site et enregistre ce que vous y saisissez',
  },
  'track.hubspot.com': {
    displayName: 'HubSpot Tracking',
    company: 'HubSpot',
    category: 'analytics',
    description: 'Suit vos visites pour que le site sache ce qui vous intéresse',
  },
  'cdn.mxpnl.com': {
    displayName: 'Mixpanel',
    category: 'analytics',
    description: 'Analyse vos actions sur le site, clic par clic',
  },
  'cdn4.mxpnl.com': {
    displayName: 'Mixpanel',
    category: 'analytics',
    description: 'Analyse vos actions sur le site, clic par clic',
  },
  'amplitude.com': AMPLITUDE,
  'cdn.amplitude.com': AMPLITUDE,
  'ct.pinterest.com': {
    displayName: 'Pinterest',
    category: 'social',
    description: 'Signale à Pinterest ce que vous faites ici pour vous montrer des publicités',
  },
  'chartbeat.net': {
    displayName: 'Chartbeat',
    category: 'analytics',
    description: 'Mesure en direct les articles que vous lisez, et combien de temps',
  },
  'outbrain.com': OUTBRAIN,
  'outbrainimg.com': OUTBRAIN,
  'amazon-adsystem.com': {
    displayName: 'Amazon Ads',
    category: 'advertising',
    description: "Choisit les publicités d'Amazon selon votre navigation",
  },
  'doubleverify.com': {
    displayName: 'DoubleVerify',
    category: 'advertising',
    description: 'Vérifie que les publicités sont bien vues, en observant votre navigateur',
  },
  'pixels.spotify.com': {
    displayName: 'Spotify',
    category: 'advertising',
    description: 'Indique à Spotify que vous avez visité ce site',
  },
  'cdn.heapanalytics.com': {
    displayName: 'Heap Analytics',
    category: 'analytics',
    description: 'Enregistre automatiquement vos clics et vos actions sur le site',
  },
  'mouseflow.com': {
    displayName: 'Mouseflow',
    category: 'analytics',
    description: 'Enregistre les mouvements de votre souris pour rejouer votre visite',
  },
  'cdn.rollbar.com': {
    displayName: 'Rollbar',
    category: 'analytics',
    description: 'Signale au site les pannes que vous rencontrez, avec des détails sur votre appareil',
  },
  'tags.tiqcdn.com': {
    displayName: 'Tealium',
    category: 'analytics',
    description: "Permet au site d'ajouter des outils de suivi et de leur transmettre vos actions",
  },
  'static.criteo.net': {
    displayName: 'Criteo',
    category: 'advertising',
    description: "Retient les produits que vous regardez pour vous les remontrer sur d'autres sites",
  },
  'bat.bing.com': {
    displayName: 'Microsoft Ads',
    category: 'advertising',
    description: 'Indique à Microsoft ce que vous faites après un clic sur une de ses publicités',
  },
  'ads.yahoo.com': {
    displayName: 'Yahoo Ads',
    category: 'advertising',
    description: 'Affiche des publicités Yahoo choisies selon votre navigation',
  },
  'a.klaviyo.com': {
    displayName: 'Klaviyo',
    category: 'advertising',
    description: 'Suit vos achats et vos visites pour vous envoyer des e-mails promotionnels',
  },
  'widget.trustpilot.com': {
    displayName: 'Trustpilot',
    category: 'other',
    description: 'Affiche les avis clients et signale à Trustpilot que vous consultez ce site',
  },
}
