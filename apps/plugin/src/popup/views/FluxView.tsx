import type { PiiDetection } from '@trackshield/shared-types'
import type { View } from '../App.js'
import { PopupShell } from '../components/layout/PopupShell.js'
import { PopupHeader } from '../components/layout/PopupHeader.js'
import { CompanyAvatar } from '../components/primitives/CompanyAvatar.js'
import { Badge } from '../components/primitives/Badge.js'
import { PiiTag } from '../components/domain/PiiTag.js'
import { MaskedValue } from '../components/primitives/MaskedValue.js'
import { useSessionStore, piiKey } from '../stores/session.store.js'
import { PII_SEVERITY, piiName } from '../types/pii.js'
import { namedFirst } from '../types/tracker-order.js'
import { CATEGORY_COLOR, CATEGORY_SEVERITY } from '../types/tracker-category.js'
import { CATEGORY_LABEL } from '../../shared/tracker-category.js'

interface FluxViewProps {
  onNavigate: (view: View) => void
}

interface GroupedEntry {
  pii: PiiDetection
  count: number
}

function groupByDestination(piis: PiiDetection[]): Map<string, GroupedEntry[]> {
  const byDest = new Map<string, Map<string, GroupedEntry>>()
  for (const pii of piis) {
    if (!byDest.has(pii.destination)) byDest.set(pii.destination, new Map())
    const destMap = byDest.get(pii.destination)!
    const key = piiKey(pii)
    const existing = destMap.get(key)
    if (existing) {
      existing.count++
    } else {
      destMap.set(key, { pii, count: 1 })
    }
  }
  const result = new Map<string, GroupedEntry[]>()
  for (const [dest, valueMap] of byDest.entries()) {
    result.set(dest, Array.from(valueMap.values()).sort((a, b) => b.count - a.count))
  }
  return result
}

/** Les données qui permettent de reconnaître ou de contacter quelqu'un */
const SHOWN_TYPES = new Set<string>(['EMAIL', 'TEL', 'LOC', 'ID_PUB'])

export default function FluxView({ onNavigate }: FluxViewProps): JSX.Element {
  const { trackers, piis, currentDomain } = useSessionStore()
  const visiblePiis = piis.filter(p => SHOWN_TYPES.has(p.type))
  const grouped = groupByDestination(visiblePiis)
  const isEmpty = trackers.length === 0 && visiblePiis.length === 0

  return (
    <PopupShell>
      <PopupHeader url={currentDomain ?? '—'} />
      <div className="flex-1 overflow-y-auto" style={{ padding: '14px 15px' }}>

        {isEmpty ? (
          <p style={{ fontSize: 12, color: '#4E5368', marginTop: 8 }}>Aucun flux détecté.</p>
        ) : (
          <>
            {visiblePiis.length > 0 && (
              <>
                <div style={{ fontSize: 10, fontWeight: 600, color: '#4E5368', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 8 }}>
                  Données personnelles transmises
                </div>
                <div className="flex flex-col" style={{ gap: 12, marginBottom: trackers.length > 0 ? 14 : 0 }}>
                  {Array.from(grouped.entries()).map(([destination, entries]) => {
                    const name = entries.find(({ pii }) => pii.destinationName)?.pii.destinationName
                    return (
                    <div key={destination}>
                      <div style={{ marginBottom: 6 }}>
                        <div className="truncate" title={destination} style={{ fontSize: 10, fontWeight: 600, color: '#8B90A8' }}>
                          {name ?? destination}
                        </div>
                        {name && (
                          <div className="truncate" style={{ fontSize: 9, color: '#4E5368', fontFamily: "'DM Mono', monospace" }}>
                            {destination}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col pl-2" style={{ gap: 4, borderLeft: '1px solid rgba(255,255,255,.06)' }}>
                        {entries.map(({ pii, count }, i) => (
                          <div key={i} className="flex flex-col" style={{ gap: 2 }}>
                            <div style={{ fontSize: 11, fontWeight: 500, color: '#EEF0F8' }}>
                              {piiName(pii)}
                            </div>
                            <div className="flex items-center" style={{ gap: 8 }}>
                              <MaskedValue value={pii.maskedValue} severity={PII_SEVERITY[pii.type]} />
                              <PiiTag type={pii.type} />
                              {count > 1 && (
                                <span style={{ fontSize: 9, color: '#4E5368', marginLeft: 'auto' }}>×{count}</span>
                              )}
                            </div>
                            {pii.description && (
                              <div style={{ fontSize: 9, color: '#4E5368', lineHeight: 1.4 }}>
                                {pii.description}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                    )
                  })}
                </div>
              </>
            )}

            {trackers.length > 0 && (
              <>
                <div style={{ fontSize: 10, fontWeight: 600, color: '#4E5368', textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: 8 }}>
                  Ces entreprises savent que vous êtes ici
                </div>
                <div>
                  {namedFirst(trackers).map((tracker, i) => {
                    const name = tracker.displayName ?? tracker.company
                    return (
                      <div
                        key={i}
                        className="flex items-center last:border-0"
                        style={{ gap: 10, padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,.06)' }}
                      >
                        <CompanyAvatar
                          initials={name.slice(0, 1).toUpperCase()}
                          color={CATEGORY_COLOR[tracker.category]}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="truncate" title={tracker.domain} style={{ fontSize: 12, fontWeight: 500, color: '#EEF0F8' }}>
                            {name}
                          </div>
                          {name !== tracker.domain && (
                            <div className="truncate" style={{ fontSize: 10, color: '#4E5368', fontFamily: "'DM Mono', monospace" }}>
                              {tracker.domain}
                            </div>
                          )}
                          {tracker.trackerDescription && (
                            <div style={{ fontSize: 10, color: '#8B90A8', lineHeight: 1.4, marginTop: 2 }}>
                              {tracker.trackerDescription}
                            </div>
                          )}
                        </div>
                        <Badge severity={CATEGORY_SEVERITY[tracker.category]} className="shrink-0 whitespace-nowrap">
                          {CATEGORY_LABEL[tracker.category]}
                        </Badge>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </>
        )}
      </div>

      <div style={{ padding: '8px 15px 14px' }}>
        <button
          onClick={() => onNavigate('main')}
          style={{ fontSize: 11, color: '#8B90A8', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
        >
          ← Retour
        </button>
      </div>
    </PopupShell>
  )
}
