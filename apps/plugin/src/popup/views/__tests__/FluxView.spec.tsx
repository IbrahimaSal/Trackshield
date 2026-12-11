import { render, screen, fireEvent } from '@testing-library/react'
import { useSessionStore } from '../../stores/session.store.js'
import FluxView from '../FluxView.js'
import type { PiiDetection, TrackerMatch } from '@trackshield/shared-types'

const TRACKER: TrackerMatch = {
  domain: 'google-analytics.com',
  category: 'analytics',
  company: 'Google Analytics',
  requestCount: 1,
}

const TRACKER_FB: TrackerMatch = {
  domain: 'pixel.facebook.com',
  category: 'advertising',
  company: 'Meta',
  requestCount: 3,
}

const PII_EMAIL: PiiDetection = {
  type: 'EMAIL',
  maskedValue: 'j••••@gmail.com',
  destination: 'pixel.facebook.com',
  timestamp: 1000,
}

const PII_PHONE: PiiDetection = {
  type: 'TEL',
  maskedValue: '+336••••5678',
  destination: 'pixel.facebook.com',
  timestamp: 2000,
}

const PII_ID: PiiDetection = {
  type: 'ID_PUB',
  maskedValue: 'ga-••••••••',
  destination: 'google-analytics.com',
  timestamp: 3000,
}

const PII_LOC: PiiDetection = {
  type: 'LOC',
  maskedValue: 'Paris••••',
  destination: 'google-analytics.com',
  timestamp: 3000,
}

const mockNavigate = vi.fn()

beforeEach(() => {
  useSessionStore.setState({ trackers: [], piis: [], score: null, currentDomain: null })
  mockNavigate.mockReset()
})

describe('FluxView — état vide', () => {
  it("affiche le message vide quand aucun tracker ni PII n'est détecté", () => {
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText(/aucun flux détecté/i)).toBeInTheDocument()
  })

  it("n'affiche pas le message vide quand des trackers sont présents", () => {
    useSessionStore.setState({ trackers: [TRACKER] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.queryByText(/aucun flux détecté/i)).not.toBeInTheDocument()
  })
})

describe('FluxView — section trackers', () => {
  it("affiche le nom de l'entreprise du tracker", () => {
    useSessionStore.setState({ trackers: [TRACKER] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('Google Analytics')).toBeInTheDocument()
  })

  it("affiche le domaine du tracker", () => {
    useSessionStore.setState({ trackers: [TRACKER] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('google-analytics.com')).toBeInTheDocument()
  })

  it("affiche plusieurs trackers", () => {
    useSessionStore.setState({ trackers: [TRACKER, TRACKER_FB] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('Google Analytics')).toBeInTheDocument()
    expect(screen.getByText('Meta')).toBeInTheDocument()
  })
})

describe('FluxView : référentiel des trackers', () => {
  const NAMED: TrackerMatch = {
    domain: 'ad.doubleclick.net',
    category: 'advertising',
    company: 'doubleclick',
    requestCount: 1,
    displayName: 'Google Display Ads',
    trackerDescription: 'Affiche des images publicitaires de Google et compte vos clics',
  }

  it('affiche le nom lisible, le domaine, la catégorie et la description sans interaction', () => {
    useSessionStore.setState({ trackers: [NAMED] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('Google Display Ads')).toBeInTheDocument()
    expect(screen.getByText('ad.doubleclick.net')).toBeInTheDocument()
    expect(screen.getByText('Publicité')).toBeInTheDocument()
    expect(screen.getByText(/images publicitaires de Google/)).toBeInTheDocument()
    expect(screen.queryByText('doubleclick')).not.toBeInTheDocument()
  })

  it("affiche une seule fois le domaine d'un tracker inconnu", () => {
    useSessionStore.setState({
      trackers: [{ domain: 'cdn.inconnu.io', category: 'analytics', company: 'inconnu', requestCount: 1, displayName: 'cdn.inconnu.io' }],
    })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getAllByText('cdn.inconnu.io')).toHaveLength(1)
  })

  it("nomme le destinataire même si la première donnée qu'il a reçue n'a pas de nom", () => {
    useSessionStore.setState({ piis: [PII_EMAIL, { ...PII_PHONE, destinationName: 'Facebook Pixel' }] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('Facebook Pixel')).toBeInTheDocument()
  })

  it('nomme le destinataire des données et garde son domaine en sous-texte', () => {
    useSessionStore.setState({ piis: [{ ...PII_EMAIL, destinationName: 'Facebook Pixel' }] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('Facebook Pixel')).toBeInTheDocument()
    expect(screen.getByText('pixel.facebook.com')).toBeInTheDocument()
  })
})

describe('FluxView — section PIIs', () => {
  it("affiche la valeur masquée de chaque PII", () => {
    useSessionStore.setState({ piis: [PII_EMAIL, PII_PHONE] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('j••••@gmail.com')).toBeInTheDocument()
    expect(screen.getByText('+336••••5678')).toBeInTheDocument()
  })

  it("groupe les PII par domaine destinataire", () => {
    useSessionStore.setState({ piis: [PII_EMAIL, PII_PHONE, PII_LOC] })
    render(<FluxView onNavigate={mockNavigate} />)
    const facebookHeaders = screen.getAllByText(/pixel\.facebook\.com/)
    expect(facebookHeaders.length).toBe(1)
    const googleHeaders = screen.getAllByText(/google-analytics\.com/)
    expect(googleHeaders.length).toBe(1)
  })

  it("n'affiche pas le message vide quand des PIIs sont présentes", () => {
    useSessionStore.setState({ piis: [PII_EMAIL] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.queryByText(/aucun flux détecté/i)).not.toBeInTheDocument()
  })

  it('affiche les identifiants avec ce qu’ils sont', () => {
    useSessionStore.setState({ piis: [{ ...PII_ID, label: 'Identifiant visiteur Google Analytics' }] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('ga-••••••••')).toBeInTheDocument()
    expect(screen.getByText('Identifiant visiteur Google Analytics')).toBeInTheDocument()
  })

  it('n’affiche pas les données de navigation, qui ne permettent pas de reconnaître quelqu’un', () => {
    useSessionStore.setState({ piis: [{ ...PII_ID, type: 'COMPORTEMENT' }] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText(/aucun flux détecté/i)).toBeInTheDocument()
  })

  it("affiche ×2 pour deux détections identiques vers la même destination", () => {
    const DUP: PiiDetection = { ...PII_EMAIL }
    useSessionStore.setState({ piis: [PII_EMAIL, DUP] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('×2')).toBeInTheDocument()
  })

  it("n'affiche qu'une seule ligne pour des PIIs identiques vers la même destination", () => {
    const DUP: PiiDetection = { ...PII_EMAIL }
    useSessionStore.setState({ piis: [PII_EMAIL, DUP] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getAllByText('j••••@gmail.com')).toHaveLength(1)
  })

  it("n'affiche pas ×1 pour les entrées non dupliquées", () => {
    useSessionStore.setState({ piis: [PII_EMAIL] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.queryByText('×1')).not.toBeInTheDocument()
  })

  it("trie les entrées par nombre d'occurrences décroissant dans un groupe", () => {
    const DUP_EMAIL: PiiDetection = { ...PII_EMAIL }
    useSessionStore.setState({ piis: [PII_PHONE, PII_EMAIL, DUP_EMAIL] })
    render(<FluxView onNavigate={mockNavigate} />)
    const container = screen.getByText('j••••@gmail.com').closest('[class]')!
    const phoneEl = screen.getByText('+336••••5678').closest('[class]')!
    expect(container.compareDocumentPosition(phoneEl)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })
})

describe('FluxView — labels et descriptions', () => {
  it("affiche le label de la PII quand il est présent", () => {
    const pii: PiiDetection = { ...PII_EMAIL, label: 'Votre adresse e-mail' }
    useSessionStore.setState({ piis: [pii] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('Votre adresse e-mail')).toBeInTheDocument()
  })

  it("affiche la description de la PII quand elle est présente", () => {
    const pii: PiiDetection = {
      ...PII_EMAIL,
      label: 'Votre adresse e-mail',
      description: "Permet de vous identifier sur d'autres sites.",
    }
    useSessionStore.setState({ piis: [pii] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText(/Permet de vous identifier/i)).toBeInTheDocument()
  })

  it("affiche la valeur masquée même sans label", () => {
    useSessionStore.setState({ piis: [PII_EMAIL] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('j••••@gmail.com')).toBeInTheDocument()
  })

  it("affiche le label pour une PII TEL", () => {
    const pii: PiiDetection = { ...PII_PHONE, label: 'Votre numéro de téléphone' }
    useSessionStore.setState({ piis: [pii] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('Votre numéro de téléphone')).toBeInTheDocument()
  })

  it("affiche le label pour une PII LOC", () => {
    const pii: PiiDetection = { ...PII_LOC, label: 'Votre localisation' }
    useSessionStore.setState({ piis: [pii] })
    render(<FluxView onNavigate={mockNavigate} />)
    expect(screen.getByText('Votre localisation')).toBeInTheDocument()
  })
})

describe('FluxView — navigation', () => {
  it("le bouton retour appelle onNavigate avec 'main'", () => {
    render(<FluxView onNavigate={mockNavigate} />)
    fireEvent.click(screen.getByText(/retour/i))
    expect(mockNavigate).toHaveBeenCalledWith('main')
  })
})

describe('FluxView : titre de la liste des entreprises', () => {
  it('dit ce que ces entreprises apprennent', () => {
    useSessionStore.setState({ trackers: [TRACKER], piis: [] })
    render(<FluxView onNavigate={mockNavigate} />)

    expect(screen.getByText('Ces entreprises savent que vous êtes ici')).toBeInTheDocument()
  })
})

describe('FluxView : sur un site chargé', () => {
  const trackers: TrackerMatch[] = [
    ...Array.from({ length: 30 }, (_, i): TrackerMatch => ({
      domain: `regie${i}.example`, category: 'advertising', company: `regie${i}.example`, requestCount: 1,
    })),
    { ...TRACKER_FB, displayName: 'Facebook Pixel', trackerDescription: 'Signale à Facebook ce que vous faites ici' },
  ]

  it('montre les données transmises avant la liste des entreprises', () => {
    useSessionStore.setState({ trackers, piis: [PII_EMAIL] })
    render(<FluxView onNavigate={mockNavigate} />)

    const data = screen.getByText('Données personnelles transmises')
    const companies = screen.getByText('Ces entreprises savent que vous êtes ici')
    expect(data.compareDocumentPosition(companies) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('commence la liste des entreprises par celles que l’on sait nommer', () => {
    useSessionStore.setState({ trackers, piis: [] })
    render(<FluxView onNavigate={mockNavigate} />)

    const named = screen.getByText('Facebook Pixel')
    expect(named.compareDocumentPosition(screen.getByText('regie0.example')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
