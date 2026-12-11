import { act, cleanup, render, screen } from '@testing-library/react'
import { useSessionStore } from '../../stores/session.store.js'
import PopupMain from '../PopupMain.js'
// Le test de l'analyseur (test_score_route.py) lit le même fichier
import contract from '../../../../../../packages/shared-types/contracts/score.json'
import type { TrackerMatch, PiiDetection } from '@trackshield/shared-types'

const mockNavigate = vi.fn()

const TRACKER: TrackerMatch = {
  domain: 'google-analytics.com',
  category: 'analytics',
  company: 'Google',
  requestCount: 1,
}

const PII: PiiDetection = {
  type: 'EMAIL',
  maskedValue: 'j••••@gmail.com',
  destination: 'pixel.facebook.com',
  timestamp: 1000,
}

beforeEach(() => {
  useSessionStore.setState({ trackers: [], piis: [], score: null, currentDomain: null })
  mockNavigate.mockReset()
})

describe('PopupMain — état site propre (OkBox)', () => {
  it("affiche l'encart vert quand aucun tracker ni PII", () => {
    render(<PopupMain onNavigate={mockNavigate} />)
    expect(screen.getByText(/ce site respecte votre vie privée/i)).toBeInTheDocument()
  })

  it("affiche l'encart vert même quand des trackers sont détectés (si 0 PII)", () => {
    useSessionStore.setState({ trackers: [TRACKER] })
    render(<PopupMain onNavigate={mockNavigate} />)
    expect(screen.getByText(/ce site respecte votre vie privée/i)).toBeInTheDocument()
  })

  it("n'affiche pas l'encart vert quand des PIIs sont détectées", () => {
    useSessionStore.setState({ piis: [PII] })
    render(<PopupMain onNavigate={mockNavigate} />)
    expect(screen.queryByText(/ce site respecte votre vie privée/i)).not.toBeInTheDocument()
  })

  it("n'affiche pas la section trackers quand aucun tracker", () => {
    render(<PopupMain onNavigate={mockNavigate} />)
    expect(screen.queryByText(/trackers actifs/i)).not.toBeInTheDocument()
  })

  it("affiche la section trackers quand des trackers sont détectés", () => {
    useSessionStore.setState({ trackers: [TRACKER] })
    render(<PopupMain onNavigate={mockNavigate} />)
    expect(screen.getByText(/trackers actifs/i)).toBeInTheDocument()
  })
})

describe('PopupMain : score RGPD', () => {
  afterEach(() => { vi.unstubAllGlobals() })

  function renderWithAnalyzer(fetchMock: ReturnType<typeof vi.fn>): void {
    vi.stubGlobal('chrome', { storage: { local: { get: vi.fn().mockResolvedValue({}) } } })
    vi.stubGlobal('fetch', fetchMock)
    useSessionStore.setState({ currentDomain: 'example.com', trackers: [TRACKER], piis: [PII] })
    render(<PopupMain onNavigate={mockNavigate} />)
  }

  it("envoie les types de données à l'analyseur et affiche sa note, selon le contrat", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => contract.response })
    renderWithAnalyzer(fetchMock)

    expect(await screen.findByText(`Score RGPD : ${contract.response.grade}`)).toBeInTheDocument()
    expect(fetchMock.mock.calls[0]![0]).toBe('http://localhost:8000/score')
    expect(JSON.parse(fetchMock.mock.calls[0]![1].body as string)).toEqual(contract.request)
  })

  const GRADE_D = {
    ok: true,
    json: async () => ({ grade: 'D', score: 42, breakdown: { trackers: 95, pii: 80, cookies: 100, destinations: 100 } }),
  }

  it("efface l'ancienne note tant que la nouvelle n'est pas arrivée", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(GRADE_D).mockReturnValue(new Promise(() => {}))
    renderWithAnalyzer(fetchMock)
    expect(await screen.findByText('Score RGPD : D')).toBeInTheDocument()

    act(() => useSessionStore.setState({ trackers: [TRACKER, { ...TRACKER, domain: 'autre.example' }] }))

    expect(screen.getByText('Score RGPD : non calculé')).toBeInTheDocument()
  })

  it('garde la note quand on revient sur cet écran sans nouvelle détection', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(GRADE_D).mockReturnValue(new Promise(() => {}))
    renderWithAnalyzer(fetchMock)
    expect(await screen.findByText('Score RGPD : D')).toBeInTheDocument()
    cleanup()

    render(<PopupMain onNavigate={mockNavigate} />)

    expect(screen.getByText('Score RGPD : D')).toBeInTheDocument()
  })

  it("abandonne la demande après 5 secondes sans réponse de l'analyseur", async () => {
    vi.useFakeTimers()
    let signal: AbortSignal | undefined
    const fetchMock = vi.fn().mockImplementation((_url: string, init: RequestInit) => {
      signal = init.signal ?? undefined
      return new Promise(() => {})
    })
    renderWithAnalyzer(fetchMock)

    await vi.advanceTimersByTimeAsync(4999)
    expect(signal?.aborted).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    expect(signal?.aborted).toBe(true)
    expect(screen.getByText('Score RGPD : non calculé')).toBeInTheDocument()
    vi.useRealTimers()
  })

  it.each([
    ['est injoignable', vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))],
    ['répond en erreur', vi.fn().mockResolvedValue({ ok: false, status: 500 })],
  ])("affiche « non calculé », jamais A, quand l'analyseur %s", async (_cas, fetchMock) => {
    renderWithAnalyzer(fetchMock)

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(screen.getByText('Score RGPD : non calculé')).toBeInTheDocument()
    expect(screen.queryByText('Score RGPD : A')).not.toBeInTheDocument()
  })
})

describe('PopupMain : compteur de données', () => {
  it('compte les données et non leurs envois, comme la liste en dessous', () => {
    useSessionStore.setState({ piis: [PII, { ...PII, destination: 'ct.pinterest.com' }] })
    render(<PopupMain onNavigate={mockNavigate} />)

    expect(screen.getByText('1 donnée exposée')).toBeInTheDocument()
  })
})

describe('PopupMain : compteur et liste', () => {
  it('annonce autant de données qu’il y a de lignes, même quand une donnée figure dans les deux groupes', () => {
    useSessionStore.setState({ currentDomain: 'www.boutique.fr', piis: [{ ...PII, destination: 'www.boutique.fr' }, PII] })
    render(<PopupMain onNavigate={mockNavigate} />)

    expect(screen.getByText('2 données exposées')).toBeInTheDocument()
  })
})

describe('PopupMain : sur un site chargé', () => {
  const raw = (domain: string): TrackerMatch => ({ domain, category: 'advertising', company: domain, displayName: domain, requestCount: 1 })
  const named = (displayName: string, domain: string): TrackerMatch => ({
    domain, category: 'advertising', company: domain, displayName, trackerDescription: 'Affiche des publicités', requestCount: 1,
  })
  const shownTrackers = (): string[] => screen.getAllByTitle(/\.example$/).map((element) => element.textContent ?? '')

  it('montre les trackers nommés avant les adresses brutes, même détectés après', () => {
    useSessionStore.setState({
      trackers: [raw('a.example'), raw('b.example'), raw('c.example'), named('Criteo', 'criteo.example'), named('Outbrain', 'outbrain.example')],
    })
    render(<PopupMain onNavigate={mockNavigate} />)

    expect(shownTrackers()).toEqual(['Criteo', 'Outbrain', 'a.example'])
  })

  it('ne répète pas un nom qui répond à plusieurs adresses', () => {
    useSessionStore.setState({
      trackers: [named('Google Ads', 'un.example'), named('Google Ads', 'deux.example'), named('Criteo', 'criteo.example')],
    })
    render(<PopupMain onNavigate={mockNavigate} />)

    expect(shownTrackers()).toEqual(['Google Ads', 'Criteo'])
    expect(screen.getByText('3 trackers')).toBeInTheDocument()
  })
})
