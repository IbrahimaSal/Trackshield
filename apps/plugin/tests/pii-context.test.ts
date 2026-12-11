import { describe, it, expect } from 'vitest'
import { PiiDetector } from '../src/background/pii-detector.js'

const detector = new PiiDetector()

describe('Contexte lisible des données détectées', () => {
  it.each([
    [
      'EMAIL',
      'email=jean.test@example.com',
      'Votre adresse e-mail',
      "Permet de vous identifier sur d'autres sites et applis, même sans compte. Vous pourrez recevoir des publicités ciblées liées à cette visite.",
    ],
    [
      'TEL',
      'tel=0612345678',
      'Votre numéro de téléphone',
      'Peut être utilisé pour vous contacter par SMS promotionnel ou vous cibler sur WhatsApp et Instagram.',
    ],
    [
      'LOC',
      'lat=48.8566&lng=2.3522',
      'Votre localisation',
      'Votre position géographique est transmise. Elle peut servir à personnaliser les publicités selon votre ville ou quartier.',
    ],
  ])('%s porte son libellé et sa phrase d’impact', (type, query, label, description) => {
    const detections = detector.scan(`https://tracker.example/collecte?${query}`)

    expect(detections).toContainEqual(expect.objectContaining({ type, label, description }))
  })
})
