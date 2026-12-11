import type { RgpdGrade, RgpdScore } from '@trackshield/shared-types'
import { ScoreRing } from '../domain/ScoreRing.js'
import { Badge } from '../primitives/Badge.js'

interface ScoreBlockProps {
  /** null tant que l'analyseur n'a pas répondu */
  result: RgpdScore | null
  trackerCount: number
  piiCount: number
}

const GRADE_DESCRIPTIONS: Record<RgpdGrade, string> = {
  A: 'Aucune collecte problématique.',
  B: 'Collectes mineures et conformes.',
  C: 'Quelques points à surveiller.',
  D: 'Collectes importantes détectées.',
  F: 'Collectes massives ou non conformes.',
}

export function ScoreBlock({ result, trackerCount, piiCount }: ScoreBlockProps): JSX.Element {
  const trackerSeverity = trackerCount >= 10 ? 'danger' : trackerCount >= 3 ? 'warn' : 'ok'
  const piiSeverity = piiCount > 0 ? 'danger' : 'ok'

  return (
    <div className="flex items-center gap-3.5 mb-3">
      {result ? (
        <ScoreRing grade={result.grade} score={result.score} />
      ) : (
        <div className="w-[76px] h-[76px] flex-shrink-0 rounded-full border-[7px] border-white/10 flex items-center justify-center text-2xl font-bold text-white/40">
          ?
        </div>
      )}
      <div className="flex-1">
        <div className="text-sm font-semibold mb-1">Score RGPD : {result?.grade ?? 'non calculé'}</div>
        <div className="text-[11px] text-white/60 leading-relaxed mb-2">
          {result ? GRADE_DESCRIPTIONS[result.grade] : "Il s'affiche quand l'analyseur répond."}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <Badge severity={trackerSeverity}>{trackerCount} tracker{trackerCount !== 1 ? 's' : ''}</Badge>
          <Badge severity={piiSeverity}>{piiCount} donnée{piiCount !== 1 ? 's' : ''} exposée{piiCount !== 1 ? 's' : ''}</Badge>
        </div>
      </div>
    </div>
  )
}
