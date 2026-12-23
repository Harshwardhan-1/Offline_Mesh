import { useState } from 'react'
import { Menu } from 'lucide-react'
import { DocumentCanvas } from '../editor/DocumentCanvas'
import { FormattingToolbar } from '../editor/FormattingToolbar'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import type { DemoDocument } from '../../types/document'

interface AppLayoutProps { activeDocument: DemoDocument; documents: DemoDocument[]; theme: 'light' | 'dark'; onToggleTheme: () => void; onBackToDashboard: () => void; onOpenDocument: (document: DemoDocument) => void; onNewDocument: () => void }

export function AppLayout({ activeDocument, documents, theme, onToggleTheme, onBackToDashboard, onOpenDocument, onNewDocument }: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.innerWidth < 768)
  const handleOpenDocument = (document: DemoDocument) => {
    onOpenDocument(document)
    if (window.innerWidth < 768) setSidebarCollapsed(true)
  }
  return <div className="flex min-h-screen flex-col bg-[var(--desk)]"><TopBar title={activeDocument.title} isEditor theme={theme} onToggleTheme={onToggleTheme} onBackToDashboard={onBackToDashboard} /><FormattingToolbar /><div className="relative flex min-h-0 flex-1"><Sidebar documents={documents} activeId={activeDocument.id} collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(!sidebarCollapsed)} onOpenDocument={handleOpenDocument} onNewDocument={onNewDocument} /><div className="flex min-w-0 flex-1 flex-col"><div className="border-b border-[var(--border)] bg-[var(--chrome)] px-3 py-1.5 md:hidden"><button type="button" className="icon-button size-8" onClick={() => setSidebarCollapsed(false)} aria-label="Open documents sidebar"><Menu size={18} /></button></div><DocumentCanvas document={activeDocument} /></div></div></div>
}
