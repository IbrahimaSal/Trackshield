interface PopupHeaderProps {
  url: string
}

export function PopupHeader({ url }: PopupHeaderProps): JSX.Element {
  return (
    <div className="flex items-center justify-between px-3.5 py-3 border-b border-border">
      <div className="flex items-center gap-2">
        {/* Le même fichier sert à fabriquer les icônes de l'extension (voir scripts/generate-icons.mjs) */}
        <img src="/icons/logo.svg" width={24} height={24} alt="" />
        <span className="text-[13px] font-semibold">Trackshield</span>
      </div>
      <div className="font-mono text-[10px] text-white/40 bg-surface-2 px-2 py-1 rounded">
        {url}
      </div>
    </div>
  )
}
