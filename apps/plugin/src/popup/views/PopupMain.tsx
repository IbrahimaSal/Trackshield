import { useEffect } from 'react'
import type { PiiType } from '@trackshield/shared-types'
import type { View } from '../App.js'
import { fetchScore } from '../api/score-client.js'
import { PopupShell } from '../components/layout/PopupShell.js'
import { PopupHeader } from '../components/layout/PopupHeader.js'
import { ScoreBlock } from '../components/blocks/ScoreBlock.js'
import { PiiBox } from '../components/blocks/PiiBox.js'
import { TrackerRow } from '../components/domain/TrackerRow.js'
import { useSessionStore, selectUniquePiis } from '../stores/session.store.js'
import { OkBox } from '../components/blocks/OkBox.js'
import { countData } from '../types/pii-lines.js'
import { namedFirst } from '../types/tracker-order.js'

interface PopupMainProps {
  onNavigate: (view: View) => void
}

export default function PopupMain({ onNavigate }: PopupMainProps): JSX.Element {
  const { trackers, piis, score, currentDomain, setScore } = useSessionStore()
  const uniquePiis = selectUniquePiis(piis)

  const hasAlerts = piis.length > 0
  const trackerCount = trackers.length
  const piiCount = countData(piis, currentDomain)
  // Un nom peut répondre à plusieurs adresses : une seule ligne suffit à le montrer
  const preview = Array.from(
    new Map(namedFirst(trackers).map((t) => [t.displayName ?? t.company, t])).values(),
  ).slice(0, 3)
  // Une chaîne, pour ne redemander le score que si les types détectés changent
  const piiTypes = uniquePiis.map((pii) => pii.type).join(',')

  useEffect(() => {
    if (currentDomain === null) return undefined
    let cancelled = false
    const detections = `${currentDomain}|${trackerCount}|${piiTypes}`
    // L'ancienne note ne vaut plus pour de nouvelles détections ; en revenant sur cet écran, on la garde
    if (useSessionStore.getState().scoreFor !== detections) setScore(null)
    const types = piiTypes === '' ? [] : piiTypes.split(',') as PiiType[]
    void fetchScore({ trackerCount, piiTypes: types }).then((result) => {
      if (!cancelled) setScore(result, detections)
    })
    return () => { cancelled = true }
  }, [currentDomain, trackerCount, piiTypes, setScore])

  return (
    <PopupShell>
      <PopupHeader url={currentDomain ?? '—'} />
      <div className="p-3.5 flex-1">
        <ScoreBlock
          result={score}
          trackerCount={trackerCount}
          piiCount={piiCount}
        />
        {hasAlerts && <PiiBox detections={piis} siteDomain={currentDomain} />}
        {piis.length === 0 && <OkBox />}
        {trackers.length > 0 && (
          <>
            <div className="text-[10px] font-semibold text-white/40 uppercase tracking-wider mb-2">
              Trackers actifs
            </div>
            <div>
              {preview.map((t) => (
                <TrackerRow key={t.domain} tracker={t} />
              ))}
            </div>
          </>
        )}
      </div>
      <div className="px-3.5 pb-3.5 flex gap-2">
        <button
          onClick={() => onNavigate('flux')}
          className="flex-1 flex items-center justify-center gap-1.5 text-[11px] font-medium py-2 rounded-lg text-white"
          style={{ background: '#004D98' }}
        >
          <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
            <path d="M1 6.5C1 6.5 3 3 6.5 3S12 6.5 12 6.5 10 10 6.5 10 1 6.5 1 6.5z" stroke="white" strokeWidth="1.2"/>
            <circle cx="6.5" cy="6.5" r="2" stroke="white" strokeWidth="1.2"/>
          </svg>
          Voir les flux
        </button>
        <button
          onClick={() => onNavigate('report')}
          className="flex items-center justify-center gap-1.5 text-[11px] font-medium py-2 px-3 rounded-lg"
          style={{ background: '#1A1E2A', color: '#8B90A8', border: '1px solid rgba(255,255,255,0.11)' }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <rect x="1.5" y="1" width="9" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.2"/>
            <path d="M3.5 4h5M3.5 6.5h5M3.5 9h3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
          </svg>
          Rapport
        </button>
      </div>
    </PopupShell>
  )
}
