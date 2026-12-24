import { useCallback, useState } from 'react'
import { Menu } from 'lucide-react'
import type { Editor } from '@tiptap/core'
import { DocumentCanvas } from '../editor/DocumentCanvas'
import { FormattingToolbar } from '../editor/FormattingToolbar'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import type { LocalDocument, SaveStatus } from '../../types/document'

interface AppLayoutProps { activeDocument: LocalDocument; documents: LocalDocument[]; saveStatus: SaveStatus; storageMessage?: string; theme: 'light' | 'dark'; onToggleTheme: () => void; onBackToDashboard: () => void; onOpenDocument: (document: LocalDocument) => void; onNewDocument: () => void; onUpdateDocument: (id: string, updates: Pick<LocalDocument, 'title' | 'content'>) => void; onDeleteDocument: (id: string) => void }

export function AppLayout({ activeDocument, documents, saveStatus, storageMessage, theme, onToggleTheme, onBackToDashboard, onOpenDocument, onNewDocument, onUpdateDocument, onDeleteDocument }: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.innerWidth < 768)
  const [editor, setEditor] = useState<Editor | null>(null)
  const handleOpenDocument = (document: LocalDocument) => { onOpenDocument(document); if (window.innerWidth < 768) setSidebarCollapsed(true) }
  const handleEditorReady = useCallback((nextEditor: Editor | null) => setEditor(nextEditor), [])
  return <div className="flex min-h-screen flex-col bg-[var(--desk)]"><TopBar title={activeDocument.title} isEditor saveStatus={saveStatus} storageMessage={storageMessage} theme={theme} onToggleTheme={onToggleTheme} onBackToDashboard={onBackToDashboard} onTitleChange={(title) => onUpdateDocument(activeDocument.id, { title, content: activeDocument.content })} /><FormattingToolbar editor={editor} /><div className="relative flex min-h-0 flex-1"><Sidebar documents={documents} activeId={activeDocument.id} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} onOpenDocument={handleOpenDocument} onNewDocument={onNewDocument} onDeleteDocument={onDeleteDocument} /><div className="flex min-w-0 flex-1 flex-col"><div className="border-b border-[var(--border)] bg-[var(--chrome)] px-3 py-1.5 md:hidden"><button type="button" className="icon-button size-8" onClick={() => setSidebarCollapsed(false)} aria-label="Open documents sidebar"><Menu size={18} /></button></div><DocumentCanvas document={activeDocument} onEditorReady={handleEditorReady} onContentChange={(content) => onUpdateDocument(activeDocument.id, { title: activeDocument.title, content })} /></div></div></div>
}
