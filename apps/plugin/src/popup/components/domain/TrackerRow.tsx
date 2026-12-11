import type { ReportTracker, TrackerMatch } from '@trackshield/shared-types'
import { CompanyAvatar } from '../primitives/CompanyAvatar.js'
import { Badge } from '../primitives/Badge.js'
import { CATEGORY_COLOR, CATEGORY_SEVERITY } from '../../types/tracker-category.js'
import { CATEGORY_LABEL } from '../../../shared/tracker-category.js'

interface TrackerRowProps {
  /** Le rapport de l'analyseur ne renvoie pas displayName : on retombe alors sur company */
  tracker: ReportTracker & Pick<TrackerMatch, 'displayName'>
}

export function TrackerRow({ tracker }: TrackerRowProps): JSX.Element {
  const name = tracker.displayName ?? tracker.company
  return (
    <div className="flex items-center gap-2.5 py-1.5 border-b border-border last:border-0">
      <CompanyAvatar initials={name.slice(0, 1).toUpperCase()} color={CATEGORY_COLOR[tracker.category]} />
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium truncate" title={tracker.domain}>{name}</div>
        {name !== tracker.domain && (
          <div className="text-[10px] text-white/40 truncate">{tracker.domain}</div>
        )}
      </div>
      <Badge severity={CATEGORY_SEVERITY[tracker.category]} className="shrink-0 whitespace-nowrap">
        {CATEGORY_LABEL[tracker.category]}
      </Badge>
    </div>
  )
}
