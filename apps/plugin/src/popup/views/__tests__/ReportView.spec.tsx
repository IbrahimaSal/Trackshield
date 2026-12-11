import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useSessionStore } from '../../stores/session.store.js'
import ReportView from '../ReportView.js'
// Le test de l'analyseur (test_report_contract.py) lit le même fichier : ne pas redéfinir ces formes ici
import contract from '../../../../../../packages/shared-types/contracts/report.json'

const ANALYZER_URL = 'http://test-analyzer'

const mockReport = contract.response

const mockNavigate = vi.fn()

/** État d'un onglet où un tracker a reçu un e-mail, tel que le service worker l'enregistre. */
function visitPageWithTracker(): void {
  useSessionStore.setState({
    trackers: [
      { domain: 'www.google-analytics.com', category: 'analytics', company: 'google-analytics', requestCount: 3 },
      { domain: 'widget.trustpilot.com', category: 'other', company: 'trustpilot', requestCount: 1 },
    ],
    piis: [
      { type: 'EMAIL', maskedValue: 'je••••@example.com', destination: 'www.google-analytics.com', timestamp: 1000 },
    ],
  })
}

async function generateReport(report: typeof mockReport = mockReport): Promise<void> {
  vi.mocked(fetch).mockResolvedValue({
    ok: true,
    json: async () => report,
  } as Response)
  render(<ReportView onNavigate={mockNavigate} />)
  fireEvent.click(screen.getByRole('button', { name: /générer/i }))
  await screen.findByRole('button', { name: /télécharger/i })
}

function readBlob(blob: Blob): Promise<string> {
  return new Promise((done) => {
    const reader = new FileReader()
    reader.onload = () => done(reader.result as string)
    reader.readAsText(blob)
  })
}

beforeEach(() => {
  mockNavigate.mockReset()
  useSessionStore.setState({
    currentDomain: 'example.com',
    trackers: [],
    piis: [],
    score: null,
  })
  global.chrome = {
    storage: { local: { get: vi.fn().mockResolvedValue({ analyzerUrl: ANALYZER_URL }) } },
  } as unknown as typeof chrome
  vi.stubGlobal('fetch', vi.fn())
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn().mockReturnValue('blob:mock'),
    revokeObjectURL: vi.fn(),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ReportView', () => {
  it("affiche le bouton Générer à l'état initial", () => {
    render(<ReportView onNavigate={mockNavigate} />)
    expect(screen.getByRole('button', { name: /générer/i })).toBeInTheDocument()
  })

  it("affiche un état de chargement pendant la requête", async () => {
    vi.mocked(fetch).mockReturnValue(new Promise(() => {}))
    render(<ReportView onNavigate={mockNavigate} />)
    fireEvent.click(screen.getByRole('button', { name: /générer/i }))
    await waitFor(() => {
      expect(screen.getByText(/chargement/i)).toBeInTheDocument()
    })
  })

  it("affiche le grade et le score après une réponse réussie", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => mockReport,
    } as Response)
    render(<ReportView onNavigate={mockNavigate} />)
    fireEvent.click(screen.getByRole('button', { name: /générer/i }))
    await waitFor(() => {
      expect(screen.getByText('B')).toBeInTheDocument()
      expect(screen.getByText(/72\.5/)).toBeInTheDocument()
    })
  })

  it("affiche les recommandations du rapport", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => mockReport,
    } as Response)
    render(<ReportView onNavigate={mockNavigate} />)
    fireEvent.click(screen.getByRole('button', { name: /générer/i }))
    await waitFor(() => {
      expect(screen.getByText(/Bloquer les pixels tiers/)).toBeInTheDocument()
    })
  })

  it("affiche un message d'erreur si l'analyzer est indisponible", async () => {
    vi.mocked(fetch).mockRejectedValue(new Error('Network error'))
    render(<ReportView onNavigate={mockNavigate} />)
    fireEvent.click(screen.getByRole('button', { name: /générer/i }))
    await waitFor(() => {
      expect(screen.getByText(/indisponible/i)).toBeInTheDocument()
    })
  })

  it("affiche les données locales en mode dégradé si l'analyzer échoue", async () => {
    useSessionStore.setState({
      currentDomain: 'example.com',
      trackers: [{ domain: 'pixel.facebook.com', company: 'Facebook', category: 'advertising', requestCount: 1 }],
      piis: [{ type: 'TEL', maskedValue: '+336••••', destination: 'fb.com', timestamp: 1000 }],
      score: { grade: 'D', score: 35, breakdown: { trackers: 1, pii: 1, cookies: 0, destinations: 0 } },
    })
    vi.mocked(fetch).mockRejectedValue(new Error('Network error'))
    render(<ReportView onNavigate={mockNavigate} />)
    fireEvent.click(screen.getByRole('button', { name: /générer/i }))
    await waitFor(() => {
      expect(screen.getByText('D')).toBeInTheDocument()
    })
  })

  it("affiche le bouton Télécharger HTML après un rapport réussi", async () => {
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => mockReport,
    } as Response)
    render(<ReportView onNavigate={mockNavigate} />)
    fireEvent.click(screen.getByRole('button', { name: /générer/i }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /télécharger/i })).toBeInTheDocument()
    })
  })

  it("envoie la demande prévue par le contrat de l'analyseur, avec un tracker", async () => {
    visitPageWithTracker()
    await generateReport()

    const [, init] = vi.mocked(fetch).mock.calls[0]!
    expect(JSON.parse(init?.body as string)).toEqual(contract.request)
  })

  it('envoie le nom lisible des trackers, pour que le rapport les nomme comme le popup', async () => {
    useSessionStore.setState({
      trackers: [
        { domain: 'pixel.facebook.com', category: 'social', company: 'facebook', displayName: 'Facebook Pixel', requestCount: 1 },
      ],
    })
    await generateReport()

    const [, init] = vi.mocked(fetch).mock.calls[0]!
    expect(JSON.parse(init?.body as string).trackers).toEqual([
      { domain: 'pixel.facebook.com', category: 'social', company: 'Facebook Pixel' },
    ])
  })

  it("n'envoie qu'une fois une donnée partie plusieurs fois vers le même destinataire, comme le popup", async () => {
    visitPageWithTracker()
    const [email] = useSessionStore.getState().piis
    useSessionStore.setState({ piis: [email!, { ...email!, timestamp: 2000 }, { ...email!, timestamp: 3000 }] })
    await generateReport()

    const [, init] = vi.mocked(fetch).mock.calls[0]!
    expect(JSON.parse(init?.body as string)).toEqual(contract.request)
  })

  it("affiche le nom des trackers et les valeurs masquées de la réponse", async () => {
    await generateReport()

    expect(screen.getByText('google-analytics')).toBeInTheDocument()
    expect(screen.getByText('je••••@example.com')).toBeInTheDocument()
  })

  it("reprend les trackers et les valeurs masquées dans le HTML téléchargé", async () => {
    await generateReport()
    fireEvent.click(screen.getByRole('button', { name: /télécharger/i }))

    const html = await readBlob(vi.mocked(URL.createObjectURL).mock.calls[0]![0] as Blob)
    expect(html).toContain('google-analytics')
    expect(html).toContain('www.google-analytics.com')
    expect(html).toContain('je••••@example.com')
    expect(html).not.toContain('undefined')
    // La liste contient aussi des détails anodins : elle ne les présente pas comme des données personnelles
    expect(html).toContain('Données détectées (1)')
  })

  it("écrit les valeurs comme du texte dans le HTML téléchargé, sans cacher la suite", async () => {
    // Un site choisit les 4 premiers caractères d'une valeur masquée : "<!--" mettrait la suite en commentaire
    const hostile = '<!--<b>'
    await generateReport({
      ...mockReport,
      url: hostile,
      summary: hostile,
      recommendations: [hostile],
      trackers: [{ domain: hostile, category: 'analytics', company: hostile }],
      piis: [
        { type: 'ID_PUB', masked_value: hostile, destination: hostile },
        { type: 'EMAIL', masked_value: 'je••••@example.com', destination: 'dernier.example' },
      ],
    })
    fireEvent.click(screen.getByRole('button', { name: /télécharger/i }))

    const html = await readBlob(vi.mocked(URL.createObjectURL).mock.calls[0]![0] as Blob)
    const file = new DOMParser().parseFromString(html, 'text/html')
    expect(file.body.textContent).toContain('je••••@example.com → dernier.example')
    expect(file.querySelector('b')).toBeNull()
    expect(html).not.toContain('<!--')
  })

  it("le bouton retour appelle onNavigate avec 'main'", () => {
    render(<ReportView onNavigate={mockNavigate} />)
    fireEvent.click(screen.getByText(/retour/i))
    expect(mockNavigate).toHaveBeenCalledWith('main')
  })
})
