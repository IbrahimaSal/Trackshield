import { act, render, screen } from '@testing-library/react'
import { useSessionStore } from '../../stores/session.store.js'
import PopupMain from '../PopupMain.js'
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

  it("affiche le score renvoyé par l'analyseur", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ grade: 'D', score: 42, breakdown: { trackers: 95, pii: 80, cookies: 100, destinations: 100 } }),
    })
    renderWithAnalyzer(fetchMock)

    expect(await screen.findByText('Score RGPD : D')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8000/score', expect.objectContaining({
      body: JSON.stringify({ tracker_count: 1, pii_count: 1, cookie_count: 0, non_eu_destination_ratio: 0 }),
    }))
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
