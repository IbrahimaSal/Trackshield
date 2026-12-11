import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useSessionStore } from '../../stores/session.store.js'
import ReportView from '../ReportView.js'
import PopupMain from '../PopupMain.js'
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

/** Comme l'analyseur, qui renvoie les données qu'il a reçues. */
async function generateEchoedReport(): Promise<void> {
  vi.mocked(fetch).mockImplementation(async (_, init) => {
    const { piis } = JSON.parse(init?.body as string) as { piis: typeof mockReport.piis }
    return { ok: true, json: async () => ({ ...mockReport, piis }) } as Response
  })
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

  it("affiche le nom des trackers de la réponse et les valeurs masquées de la page", async () => {
    visitPageWithTracker()
    await generateReport()

    expect(screen.getByText('google-analytics')).toBeInTheDocument()
    expect(screen.getByText('je••••@example.com')).toBeInTheDocument()
  })

  it("reprend les trackers et les valeurs masquées dans le HTML téléchargé", async () => {
    visitPageWithTracker()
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
    useSessionStore.setState({
      piis: [
        { type: 'ID_PUB', maskedValue: hostile, destination: hostile, timestamp: 1 },
        { type: 'EMAIL', maskedValue: 'je••••@example.com', destination: 'dernier.example', timestamp: 2 },
      ],
    })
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

describe('ReportView : les mêmes données que le popup', () => {
  it('montre deux cookies différents qui se ressemblent une fois masqués', async () => {
    const cookie = { type: 'ID_PUB' as const, maskedValue: 'fb.1••••', destination: 'www.facebook.com', timestamp: 1 }
    useSessionStore.setState({
      piis: [
        { ...cookie, label: 'Identifiant Facebook Pixel', valueId: 1 },
        { ...cookie, label: 'Identifiant de clic Facebook', valueId: 2 },
      ],
    })

    await generateEchoedReport()

    expect(screen.getByText('Identifiant Facebook Pixel')).toBeInTheDocument()
    expect(screen.getByText('Identifiant de clic Facebook')).toBeInTheDocument()
  })

  it('annonce le même nombre de données et calcule la même note que le popup', async () => {
    const code = { type: 'ID_PUB' as const, maskedValue: 'abcd••••', valueId: 1, timestamp: 1 }
    useSessionStore.setState({
      currentDomain: 'example.com',
      piis: [
        // Un même code envoyé à 13 entreprises reste une seule donnée
        ...Array.from({ length: 13 }, (_, i) => ({ ...code, destination: `regie${i}.example` })),
        { type: 'EMAIL', maskedValue: 'je••••@example.com', destination: 'example.com', timestamp: 1 },
      ],
    })
    /** Ce que le popup ou le rapport a demandé à l'analyseur. */
    const sentTo = (route: string): Record<string, unknown> | undefined => {
      const call = vi.mocked(fetch).mock.calls.find(([url]) => String(url).endsWith(route))
      return call && JSON.parse(call[1]?.body as string) as Record<string, unknown>
    }
    vi.mocked(fetch).mockResolvedValue({ ok: false } as Response)
    const popup = render(<PopupMain onNavigate={mockNavigate} />)
    expect(popup.getByText('2 données exposées')).toBeInTheDocument()
    await vi.waitFor(() => expect(sentTo('/score')).toBeDefined())
    popup.unmount()

    await generateEchoedReport()
    fireEvent.click(screen.getByRole('button', { name: /télécharger/i }))

    const html = await readBlob(vi.mocked(URL.createObjectURL).mock.calls[0]![0] as Blob)
    expect(sentTo('/report')?.data_count).toBe(2)
    expect(html).toContain('Données détectées (2)')
    expect(new DOMParser().parseFromString(html, 'text/html').querySelectorAll('li[data-line]')).toHaveLength(2)
    // La note compte les envois : les deux demandes en transmettent autant
    const reported = sentTo('/report')?.piis as Array<{ type: string }>
    expect(reported.map((p) => p.type)).toEqual(sentTo('/score')?.pii_types)
  })

  it('liste toutes les adresses qui ont reçu une donnée, à l’écran et dans le fichier', async () => {
    const email = { type: 'EMAIL' as const, maskedValue: 'je••••@example.com', destinationName: 'Google Ads', timestamp: 1 }
    useSessionStore.setState({
      piis: [
        { ...email, destination: 'ad.doubleclick.net' },
        { ...email, destination: 'cm.g.doubleclick.net' },
      ],
    })

    await generateEchoedReport()
    fireEvent.click(screen.getByRole('button', { name: /Votre adresse e-mail/ }))

    expect(screen.getByText('Google Ads (ad.doubleclick.net, cm.g.doubleclick.net)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /télécharger/i }))
    const html = await readBlob(vi.mocked(URL.createObjectURL).mock.calls[0]![0] as Blob)
    expect(html).toContain('ad.doubleclick.net')
    expect(html).toContain('cm.g.doubleclick.net')
  })
})
