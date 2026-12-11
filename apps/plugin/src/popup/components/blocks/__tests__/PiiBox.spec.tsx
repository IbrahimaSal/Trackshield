import { fireEvent, render, screen, within } from '@testing-library/react'
import { PiiBox } from '../PiiBox.js'
import type { PiiDetection } from '@trackshield/shared-types'

const EMAIL: PiiDetection = {
  type: 'EMAIL',
  maskedValue: 'j••••@gmail.com',
  destination: 'pixel.facebook.com',
  timestamp: 1000,
}

const PHONE: PiiDetection = {
  type: 'TEL',
  maskedValue: '+336••••5678',
  destination: 'pixel.facebook.com',
  timestamp: 2000,
}

describe('PiiBox — déduplication', () => {
  it("affiche ×2 pour deux détections identiques", () => {
    render(<PiiBox detections={[EMAIL, { ...EMAIL }]} />)
    expect(screen.getByText('×2')).toBeInTheDocument()
  })

  it("n'affiche qu'une seule ligne pour des PIIs identiques", () => {
    render(<PiiBox detections={[EMAIL, { ...EMAIL }]} />)
    expect(screen.getAllByText('j••••@gmail.com')).toHaveLength(1)
  })

  it("n'affiche pas ×1 pour les entrées non dupliquées", () => {
    render(<PiiBox detections={[EMAIL]} />)
    expect(screen.queryByText('×1')).not.toBeInTheDocument()
  })

  it("affiche la valeur masquée suivie de la destination", () => {
    render(<PiiBox detections={[EMAIL]} />)
    expect(screen.getByText('j••••@gmail.com')).toBeInTheDocument()
    expect(screen.getByText(/pixel\.facebook\.com/)).toBeInTheDocument()
  })

  it('nomme le destinataire connu et garde son domaine en infobulle', () => {
    render(<PiiBox detections={[{ ...EMAIL, destinationName: 'Facebook Pixel' }]} />)
    expect(screen.getByText(/Facebook Pixel/)).toHaveAttribute('title', 'pixel.facebook.com')
  })

  it('montre séparément deux données différentes qui se ressemblent une fois masquées', () => {
    const cookie = { ...EMAIL, type: 'ID_PUB' as const, maskedValue: 'fb.1••••' }
    render(<PiiBox detections={[
      { ...cookie, label: 'Identifiant Facebook Pixel' },
      { ...cookie, label: 'Identifiant de clic Facebook' },
    ]} />)
    expect(screen.getAllByText('fb.1••••')).toHaveLength(2)
  })

  it('ne fait qu’une ligne pour deux adresses d’une même entreprise', () => {
    const google = { ...EMAIL, destinationName: 'Google Ads' }
    render(<PiiBox detections={[
      { ...google, destination: 'ad.doubleclick.net' },
      { ...google, destination: 'cm.g.doubleclick.net' },
    ]} />)
    expect(screen.getAllByText('j••••@gmail.com')).toHaveLength(1)
    expect(screen.getByText('×2')).toBeInTheDocument()
  })

  it("affiche les entrées triées par nombre d'occurrences décroissant", () => {
    // EMAIL × 2, PHONE × 1 — EMAIL doit apparaître avant PHONE
    render(<PiiBox detections={[PHONE, EMAIL, { ...EMAIL }]} />)
    const emailEl = screen.getByText('j••••@gmail.com')
    const phoneEl = screen.getByText('+336••••5678')
    expect(emailEl.compareDocumentPosition(phoneEl)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it("traite deux PIIs différentes vers la même destination comme deux entrées distinctes", () => {
    render(<PiiBox detections={[EMAIL, PHONE]} />)
    expect(screen.getByText('j••••@gmail.com')).toBeInTheDocument()
    expect(screen.getByText('+336••••5678')).toBeInTheDocument()
    expect(screen.queryByText('×2')).not.toBeInTheDocument()
  })
})

describe('PiiBox : qui reçoit la donnée', () => {
  it('range à part ce que collecte le site visité, adresses voisines comprises', () => {
    render(<PiiBox siteDomain="mail.google.com" detections={[
      { ...EMAIL, destination: 'play.google.com' },
      { ...PHONE, destination: 'ct.pinterest.com' },
    ]} />)

    const own = screen.getByRole('region', { name: 'Collecté par ce site' })
    const others = screen.getByRole('region', { name: "Envoyé à d'autres entreprises" })
    expect(within(own).getByText('collecté par play.google.com')).toBeInTheDocument()
    expect(within(others).getByText('envoyé à ct.pinterest.com')).toBeInTheDocument()
  })

  it('ne confond pas deux sites hébergés sous le même suffixe', () => {
    render(<PiiBox siteDomain="boutique.github.io" detections={[{ ...EMAIL, destination: 'mouchard.github.io' }]} />)

    expect(screen.queryByRole('region', { name: 'Collecté par ce site' })).not.toBeInTheDocument()
    expect(screen.getByText('envoyé à mouchard.github.io')).toBeInTheDocument()
  })
})

describe('PiiBox : une seule ligne par donnée', () => {
  const recipients = (): (string | null)[] =>
    within(screen.getByRole('list', { name: 'Destinataires' })).getAllByRole('listitem').map((item) => item.textContent)

  it('ne répète pas une donnée collectée par plusieurs adresses du site, et les liste au clic', () => {
    render(<PiiBox siteDomain="www.google.com" detections={[
      { ...EMAIL, destination: 'play.google.com' },
      { ...EMAIL, destination: 'www.google.com' },
      { ...EMAIL, destination: 'www.google.com' },
      { ...EMAIL, destination: 'ogads-pa.clients6.google.com' },
    ]} />)

    expect(screen.getAllByText('j••••@gmail.com')).toHaveLength(1)
    expect(screen.getByText('×4')).toBeInTheDocument()
    expect(screen.getByText('collecté par www.google.com et 2 autres')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button'))

    expect(recipients()).toEqual(['www.google.com', 'play.google.com', 'ogads-pa.clients6.google.com'])
  })

  it('dit à combien d’entreprises part une même donnée, les entreprises connues en premier', () => {
    render(<PiiBox siteDomain="www.lemonde.fr" detections={[
      { ...EMAIL, destination: 'simage2.pubmatic.com' },
      { ...EMAIL, destination: 'ad.doubleclick.net', destinationName: 'Google Ads' },
      { ...EMAIL, destination: 'cm.g.doubleclick.net', destinationName: 'Google Ads' },
      { ...EMAIL, destination: 'x.bidswitch.net' },
    ]} />)

    expect(screen.getAllByText('j••••@gmail.com')).toHaveLength(1)
    expect(screen.getByText('envoyé à Google Ads et 2 autres')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button'))

    expect(recipients()).toEqual([
      'Google Ads (ad.doubleclick.net, cm.g.doubleclick.net)',
      'simage2.pubmatic.com',
      'x.bidswitch.net',
    ])
  })

  it('nomme les deux destinataires quand il n’y en a que deux', () => {
    render(<PiiBox detections={[
      { ...EMAIL, destination: 'ct.pinterest.com', destinationName: 'Pinterest' },
      { ...EMAIL, destination: 'x.bidswitch.net' },
    ]} />)

    expect(screen.getByText('envoyé à Pinterest et x.bidswitch.net')).toBeInTheDocument()
  })
})

describe('PiiBox : deux valeurs différentes', () => {
  it('ne les fusionne pas quand elles se ressemblent une fois masquées, et les numérote', () => {
    const ga = { ...EMAIL, type: 'ID_PUB' as const, maskedValue: 'GA1.••••', label: 'Identifiant Google Analytics' }
    render(<PiiBox detections={[
      { ...ga, valueId: 1, destination: 'a.example' },
      { ...ga, valueId: 2, destination: 'b.example' },
    ]} />)

    expect(screen.getByText('Identifiant Google Analytics n° 1')).toBeInTheDocument()
    expect(screen.getByText('Identifiant Google Analytics n° 2')).toBeInTheDocument()
    expect(screen.getByText('envoyé à a.example')).toBeInTheDocument()
    expect(screen.getByText('envoyé à b.example')).toBeInTheDocument()
  })
})
