import { useState } from 'react'
import { PII_SEVERITY, piiName } from '../../types/pii.js'
import type { PiiLineData } from '../../types/pii-lines.js'
import { MaskedValue } from '../primitives/MaskedValue.js'

interface PiiLineProps {
  line: PiiLineData
  /** Vrai quand les destinataires sont le site visité lui-même */
  ownSite: boolean
}

function summarize(names: string[]): string {
  return names.length > 2 ? `${names[0]} et ${names.length - 1} autres` : names.join(' et ')
}

/** Une donnée : ce que c'est, à quoi elle sert et qui la reçoit. Un clic ouvre le détail. */
export function PiiLine({ line: { pii, count, recipients, variant }, ownSite }: PiiLineProps): JSX.Element {
  const [open, setOpen] = useState(false)
  const { declaredUses, description = '' } = pii
  // La première phrase reste visible, la suite attend le clic
  const [summary, ...more] = description.split(/(?<=\.)\s+/)

  return (
    <div className="min-w-0">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="block w-full text-left">
        <span className="flex items-baseline gap-2 text-[11px] font-medium text-white/90">
          <span className="flex-1">{variant ? `${piiName(pii)} n° ${variant}` : piiName(pii)}</span>
          {count > 1 && <span className="shrink-0 text-[9px] text-white/40">×{count}</span>}
          <span aria-hidden="true" className="shrink-0 text-white/40">{open ? '▾' : '▸'}</span>
        </span>
        {summary && <span className="block text-[10px] leading-snug text-white/60">{summary}</span>}
        <span className="flex items-baseline gap-1.5 text-[10px] text-white/50">
          <MaskedValue value={pii.maskedValue} severity={PII_SEVERITY[pii.type]} />
          <span
            className="min-w-0 break-words"
            title={recipients.length === 1 ? recipients[0]?.addresses.join(', ') : undefined}
          >
            {`${ownSite ? 'collecté par' : 'envoyé à'} ${summarize(recipients.map((r) => r.name))}`}
          </span>
        </span>
      </button>
      {open && (
        <div className="mt-1 ml-0.5 border-l border-white/10 pl-2 text-[10px] leading-snug text-white/70">
          {more.length > 0 && <p>{more.join(' ')}</p>}
          {declaredUses ? (
            <>
              <p>{declaredUses.company} dit s’en servir pour :</p>
              <ul className="list-disc pl-3.5">
                {declaredUses.uses.map((use) => <li key={use}>{use}</li>)}
              </ul>
            </>
          ) : pii.type === 'ID_PUB' && !pii.selfExplanatory && (
            <p>Nous ne savons pas en détail ce que ce code permet.</p>
          )}
          <p className="mt-1 text-white/50">{ownSite ? 'Collecté par ce site :' : 'Envoyé à :'}</p>
          <ul aria-label="Destinataires" className="break-all text-white/50">
            {recipients.map(({ name, addresses }) => (
              <li key={name}>{addresses.join() === name ? name : `${name} (${addresses.join(', ')})`}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
