import type { PiiDetection } from '@trackshield/shared-types'
import { PII_SEVERITY, piiName } from '../../types/pii.js'
import { MaskedValue } from '../primitives/MaskedValue.js'

interface PiiLineProps {
  detection: PiiDetection
}

/** Une donnée transmise : ce que c'est, sa valeur masquée et qui la reçoit. */
export function PiiLine({ detection }: PiiLineProps): JSX.Element {
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-medium text-white/90">{piiName(detection)}</div>
      <div className="flex items-center gap-1.5 text-[10px] text-white/50">
        <MaskedValue value={detection.maskedValue} severity={PII_SEVERITY[detection.type]} />
        <span className="truncate" title={detection.destination}>
          envoyé à {detection.destinationName ?? detection.destination}
        </span>
      </div>
    </div>
  )
}
