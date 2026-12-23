import { FileText, Trash2 } from 'lucide-react'
import type { LocalDocument } from '../../types/document'

interface DocumentListProps { documents: LocalDocument[]; activeId: string; onOpen: (document: LocalDocument) => void; onDelete: (id: string) => void }

export function DocumentList({ documents, activeId, onOpen, onDelete }: DocumentListProps) {
  return <div className="space-y-1">{documents.map((document) => <div key={document.id} className={`group flex items-center rounded-lg ${document.id === activeId ? 'bg-[var(--chrome)]' : 'hover:bg-[var(--chrome)]'}`}><button type="button" onClick={() => onOpen(document)} className={`flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2.5 text-left text-sm ${document.id === activeId ? 'font-semibold text-[var(--ink)]' : 'text-[var(--muted)]'}`}><FileText size={16} style={{ color: document.color }} /><span className="truncate">{document.title || 'Untitled document'}</span></button><button type="button" onClick={() => onDelete(document.id)} className="icon-button mr-1 size-7 opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label={`Delete ${document.title || 'untitled document'}`}><Trash2 size={14} /></button></div>)}</div>
}
