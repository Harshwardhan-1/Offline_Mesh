import { ArrowUpRight, Clock3, FileText } from 'lucide-react'
import type { DemoDocument } from '../../types/document'

interface DocumentCardProps { document: DemoDocument; onOpen: (document: DemoDocument) => void }

export function DocumentCard({ document, onOpen }: DocumentCardProps) {
  return (
    <button type="button" onClick={() => onOpen(document)} className="group flex min-h-55 flex-col rounded-xl border border-[var(--border)] bg-[var(--paper)] p-5 text-left transition-colors hover:bg-[var(--chrome)]">
      <div className="flex items-start justify-between"><span className="flex size-10 items-center justify-center rounded-lg text-white" style={{ backgroundColor: document.color }}><FileText size={20} /></span><ArrowUpRight size={18} className="text-[var(--muted)] opacity-0 transition-opacity group-hover:opacity-100" /></div>
      <h3 className="mt-7 text-base font-semibold text-[var(--ink)]">{document.title}</h3>
      <p className="mt-2 line-clamp-2 text-sm leading-5 text-[var(--muted)]">{document.excerpt}</p>
      <div className="mt-auto flex items-center gap-1.5 pt-5 text-xs text-[var(--muted)]"><Clock3 size={13} />{document.modified}</div>
    </button>
  )
}
