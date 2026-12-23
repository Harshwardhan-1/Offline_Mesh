import { FileText } from 'lucide-react'
import type { DemoDocument } from '../../types/document'

interface DocumentListProps { documents: DemoDocument[]; activeId: string; onOpen: (document: DemoDocument) => void }

export function DocumentList({ documents, activeId, onOpen }: DocumentListProps) {
  return <div className="space-y-1">{documents.map((document) => <button type="button" key={document.id} onClick={() => onOpen(document)} className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left text-sm ${document.id === activeId ? 'bg-[var(--chrome)] font-semibold text-[var(--ink)]' : 'text-[var(--muted)] hover:bg-[var(--chrome)]'}`}><FileText size={16} style={{ color: document.color }} /><span className="truncate">{document.title}</span></button>)}</div>
}
