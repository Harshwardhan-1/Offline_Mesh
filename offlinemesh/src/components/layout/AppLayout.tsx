import { useCallback, useState } from 'react'
import { Menu } from 'lucide-react'
import type { Editor } from '@tiptap/core'
import type { Awareness } from 'y-protocols/awareness'
import { DocumentCanvas } from '../editor/DocumentCanvas'
import { FormattingToolbar } from '../editor/FormattingToolbar'
import { LanConnectionPanel } from '../collaboration/LanConnectionPanel'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import type { LocalDocument, SaveStatus } from '../../types/document'
import type { CollaborationMode, LanConnectionConfig, TransportStatus } from '../../types/collaboration'

interface AppLayoutProps {
  activeDocument: LocalDocument
  documents: LocalDocument[]
  saveStatus: SaveStatus
  storageMessage?: string
  theme: 'light' | 'dark'
  currentUser?: { id: string; displayName: string }
  authToken?: string
  collaborationMode: CollaborationMode
  lanConfig: LanConnectionConfig
  transportStatus: TransportStatus
  onToggleTheme: () => void
  onBackToDashboard: () => void
  onOpenDocument: (document: LocalDocument) => void
  onNewDocument: () => void
  onUpdateDocument: (id: string, updates: Pick<LocalDocument, 'title'>) => void
  onDocumentActivity: (id: string, preview: string) => void
  onDeleteDocument: (id: string) => void
  onCollaborationModeChange: (mode: CollaborationMode) => void
  onLanConfigChange: (config: LanConnectionConfig) => void
  onTransportStatus: (status: TransportStatus) => void
  onShare: () => void
  onAuthenticate: () => void
}

export function AppLayout({
  activeDocument,
  documents,
  saveStatus,
  storageMessage,
  theme,
  currentUser,
  authToken,
  collaborationMode,
  lanConfig,
  transportStatus,
  onToggleTheme,
  onBackToDashboard,
  onOpenDocument,
  onNewDocument,
  onUpdateDocument,
  onDocumentActivity,
  onDeleteDocument,
  onCollaborationModeChange,
  onLanConfigChange,
  onTransportStatus,
  onShare,
  onAuthenticate,
}: AppLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => window.innerWidth < 768)
  const [editor, setEditor] = useState<Editor | null>(null)
  const [awareness, setAwareness] = useState<Awareness | undefined>()
  const handleOpenDocument = (document: LocalDocument) => { onOpenDocument(document); if (window.innerWidth < 768) setSidebarCollapsed(true) }
  const handleEditorReady = useCallback((nextEditor: Editor | null) => setEditor(nextEditor), [])
  const handleAwarenessChange = useCallback((nextAwareness?: Awareness) => setAwareness(nextAwareness), [])
  return (
    <div className="flex min-h-screen flex-col bg-[var(--desk)]">
      <TopBar
        title={activeDocument.title}
        isEditor
        saveStatus={saveStatus}
        storageMessage={storageMessage}
        theme={theme}
        currentUser={currentUser}
        collaborationMode={collaborationMode}
        transportStatus={transportStatus}
        awareness={awareness}
        onToggleTheme={onToggleTheme}
        onBackToDashboard={onBackToDashboard}
        onTitleChange={(title) => onUpdateDocument(activeDocument.id, { title })}
        onCollaborationModeChange={onCollaborationModeChange}
        onShare={onShare}
        onAuthenticate={onAuthenticate}
      />
      <FormattingToolbar editor={editor} />
      {collaborationMode === 'lan' ? (
        <LanConnectionPanel
          config={lanConfig}
          status={transportStatus}
          documentId={activeDocument.id}
          onChange={onLanConfigChange}
        />
      ) : null}
      <div className="relative flex min-h-0 flex-1">
        <Sidebar
          documents={documents}
          activeId={activeDocument.id}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
          onOpenDocument={handleOpenDocument}
          onNewDocument={onNewDocument}
          onDeleteDocument={onDeleteDocument}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="border-b border-[var(--border)] bg-[var(--chrome)] px-3 py-1.5 md:hidden">
            <button
              type="button"
              className="icon-button size-8"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Open documents sidebar"
            >
              <Menu size={18} />
            </button>
          </div>
          <DocumentCanvas
            document={activeDocument}
            collaborationMode={collaborationMode}
            lanConfig={lanConfig}
            currentUser={currentUser}
            authToken={authToken}
            onEditorReady={handleEditorReady}
            onDocumentActivity={(preview) => onDocumentActivity(activeDocument.id, preview)}
            onTransportStatus={onTransportStatus}
            onAwarenessChange={handleAwarenessChange}
          />
        </div>
      </div>
    </div>
  )
}
