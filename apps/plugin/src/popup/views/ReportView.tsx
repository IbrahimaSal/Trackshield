import { useState } from 'react'
import type { PiiDetection, ReportRequestDto, ReportResponse } from '@trackshield/shared-types'
import type { View } from '../App.js'
import { useSessionStore, selectUniquePiis } from '../stores/session.store.js'
import { PiiLine } from '../components/domain/PiiLine.js'
import { countData, groupPiis, recipientDetail } from '../types/pii-lines.js'
import { piiName } from '../types/pii.js'
import { TrackerRow } from '../components/domain/TrackerRow.js'
import { SEVERITY_COLORS } from '../types/severity.js'

interface ReportViewProps {
  onNavigate: (view: View) => void
}

type State =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; report: ReportResponse; detected: PiiDetection[]; domain: string | null }
  | { status: 'error'; degraded: boolean }

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

/** Certaines valeurs du rapport viennent du site visité : elles ne doivent pas être lues comme du HTML. */
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ENTITIES[char] ?? char)
}

// Les données viennent de la page : l'analyseur n'en reçoit ni les noms, ni toutes les adresses
function buildHtml(report: ReportResponse, detected: PiiDetection[], domain: string | null): string {
  const e = escapeHtml
  // Les mêmes groupes et les mêmes lignes que le popup
  const data = groupPiis(detected, domain).map(({ title, lines }) => `<h3>${e(title)}</h3>
<ul>${lines.map(({ pii, recipients, variant }) => {
    const name = variant ? `${piiName(pii)} n° ${variant}` : piiName(pii)
    return `<li data-line>${e(name)} : ${e(pii.maskedValue)} → ${e(recipients.map(recipientDetail).join(', '))}</li>`
  }).join('')}</ul>`).join('')
  return `<!DOCTYPE html>
<html lang="fr">
<head><meta charset="UTF-8"><title>Rapport Trackshield — ${e(report.url)}</title></head>
<body>
<h1>Rapport d'audit RGPD</h1>
<p><strong>URL :</strong> ${e(report.url)}</p>
<p><strong>Note :</strong> ${e(report.grade)} (${report.score.toFixed(1)}/100)</p>
<h2>Résumé</h2><p>${e(report.summary)}</p>
<h2>Recommandations</h2><ul>${report.recommendations.map((r) => `<li>${e(r)}</li>`).join('')}</ul>
<h2>Trackers (${report.trackers.length})</h2>
<ul>${report.trackers.map((t) => `<li>${e(t.company)} — ${e(t.category)} — ${e(t.domain)}</li>`).join('')}</ul>
<h2>Données détectées (${countData(detected, domain)})</h2>
${data}
</body></html>`
}

function downloadHtml(report: ReportResponse, detected: PiiDetection[], domain: string | null): void {
  const blob = new Blob([buildHtml(report, detected, domain)], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `trackshield-rapport.html`
  a.click()
  URL.revokeObjectURL(url)
}

export default function ReportView({ onNavigate }: ReportViewProps): JSX.Element {
  const [state, setState] = useState<State>({ status: 'idle' })
  const { currentDomain, trackers, piis, score } = useSessionStore()

  async function generate(): Promise<void> {
    setState({ status: 'loading' })
    // Le rapport décrit la page telle qu'elle était au moment de la demande
    const detected = piis
    const domain = currentDomain
    try {
      const { analyzerUrl } = await chrome.storage.local.get('analyzerUrl') as { analyzerUrl?: string }
      const url = analyzerUrl ?? 'http://localhost:8000'

      const request: ReportRequestDto = {
        url: domain ?? 'unknown',
        // L'analyseur reprend company tel quel : le rapport nomme ainsi les trackers comme le popup
        trackers: trackers.map(({ domain, category, company, displayName }) => ({
          domain,
          category,
          company: displayName ?? company,
        })),
        // Sans doublons, comme pour le score du popup : sinon les deux notes diffèrent
        piis: selectUniquePiis(detected).map((p) => ({ type: p.type, masked_value: p.maskedValue, destination: p.destination })),
        data_count: countData(detected, domain),
        cookie_count: 0,
        non_eu_destination_ratio: 0,
      }
      const response = await fetch(`${url}/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      })

      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const report = await response.json() as ReportResponse
      setState({ status: 'success', report, detected, domain })
    } catch {
      setState({ status: 'error', degraded: score !== null })
    }
  }

  return (
    <div className="w-[340px] p-4 text-white flex flex-col">
      <button
        onClick={() => onNavigate('main')}
        className="text-xs text-white/40 mb-4 self-start"
      >
        ← Retour
      </button>
      <h2 className="text-sm font-semibold mb-3">Rapport d'audit</h2>

      {state.status === 'idle' && (
        <button
          onClick={generate}
          className="mt-2 px-3 py-2 rounded bg-white/10 text-xs hover:bg-white/20"
        >
          Générer le rapport
        </button>
      )}

      {state.status === 'loading' && (
        <p className="text-xs text-white/40 mt-2">Chargement en cours…</p>
      )}

      {state.status === 'error' && (
        <div className="mt-2">
          <p className="text-xs text-red-400 mb-2">Analyzer indisponible — données locales affichées.</p>
          {state.degraded && score && (
            <div className="flex items-center gap-2">
              <span
                className="text-2xl font-bold"
                style={{ color: SEVERITY_COLORS[score.grade === 'A' ? 'ok' : score.grade === 'F' ? 'danger' : 'warn'] }}
              >
                {score.grade}
              </span>
              <span className="text-xs text-white/60">{score.score.toFixed(1)} / 100</span>
            </div>
          )}
          <button
            onClick={generate}
            className="mt-3 px-3 py-1 rounded bg-white/10 text-xs hover:bg-white/20"
          >
            Réessayer
          </button>
        </div>
      )}

      {state.status === 'success' && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <span className="text-3xl font-bold text-white">{state.report.grade}</span>
            <span className="text-xs text-white/60">{state.report.score.toFixed(1)} / 100</span>
          </div>

          <p className="text-xs text-white/70">{state.report.summary}</p>

          {state.report.recommendations.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-white/50 mb-1">RECOMMANDATIONS</p>
              <ul className="flex flex-col gap-1">
                {state.report.recommendations.map((r, i) => (
                  <li key={i} className="text-xs text-white/70 flex gap-1">
                    <span className="text-white/30">→</span>
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {state.detected.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-white/50 mb-1">DONNÉES TRANSMISES</p>
              <div className="flex flex-col gap-1">
                {groupPiis(state.detected, state.domain).flatMap(({ ownSite, lines }) =>
                  lines.map((line) => <PiiLine key={`${ownSite}|${line.key}`} line={line} ownSite={ownSite} />))}
              </div>
            </div>
          )}

          {state.report.trackers.length > 0 && (
            <div>
              <p className="text-[10px] font-semibold text-white/50 mb-1">TRACKERS</p>
              {state.report.trackers.map((t) => (
                <TrackerRow key={t.domain} tracker={t} />
              ))}
            </div>
          )}

          <button
            onClick={() => downloadHtml(state.report, state.detected, state.domain)}
            className="mt-1 px-3 py-2 rounded bg-white/10 text-xs hover:bg-white/20"
          >
            Télécharger HTML
          </button>
        </div>
      )}
    </div>
  )
}
