import { useCallback, useEffect, useRef, useState } from 'react'
import { DocumentDashboard } from './components/documents/DocumentDashboard'
import { AppLayout } from './components/layout/AppLayout'
import { createDocument, loadDocuments, saveDocuments } from './lib/documentStore'
import type { LocalDocument, SaveStatus } from './types/document'

type Page = 'dashboard' | 'editor'
type Theme = 'light' | 'dark'

function App() {
  const [documents, setDocuments] = useState<LocalDocument[]>(loadDocuments)
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(() => documents[0]?.id ?? null)
  const [page, setPage] = useState<Page>('dashboard')
  const [theme, setTheme] = useState<Theme>('light')
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const documentsRef = useRef(documents)
  const saveTimerRef = useRef<number | undefined>(undefined)

  useEffect(() => { documentsRef.current = documents }, [documents])
  useEffect(() => () => { if (saveTimerRef.current !== undefined) window.clearTimeout(saveTimerRef.current) }, [])

  const queueSave = useCallback((nextDocuments: LocalDocument[]) => {
    if (saveTimerRef.current !== undefined) window.clearTimeout(saveTimerRef.current)
    setSaveStatus('saving')
    saveTimerRef.current = window.setTimeout(() => { try { saveDocuments(nextDocuments); setSaveStatus('saved') } catch { setSaveStatus('error') } }, 450)
  }, [])
  const applyDocuments = useCallback((nextDocuments: LocalDocument[]) => { documentsRef.current = nextDocuments; setDocuments(nextDocuments); queueSave(nextDocuments) }, [queueSave])
  const openDocument = (document: LocalDocument) => { setActiveDocumentId(document.id); setPage('editor') }
  const createNewDocument = () => { const document = createDocument(); applyDocuments([document, ...documentsRef.current]); setActiveDocumentId(document.id); setPage('editor') }
  const updateDocument = useCallback((id: string, updates: Pick<LocalDocument, 'title' | 'content'>) => { applyDocuments(documentsRef.current.map((document) => document.id === id ? { ...document, ...updates, updatedAt: new Date().toISOString() } : document)) }, [applyDocuments])
  const deleteDocument = (id: string) => {
    const document = documentsRef.current.find((item) => item.id === id)
    if (!document || !window.confirm(`Delete “${document.title}”? This cannot be undone.`)) return
    const nextDocuments = documentsRef.current.filter((item) => item.id !== id)
    applyDocuments(nextDocuments)
    if (id === activeDocumentId) { setActiveDocumentId(nextDocuments[0]?.id ?? null); setPage(nextDocuments.length ? 'editor' : 'dashboard') }
  }
  const activeDocument = documents.find((document) => document.id === activeDocumentId) ?? null
  const toggleTheme = () => setTheme((currentTheme) => currentTheme === 'light' ? 'dark' : 'light')

  return <div className={theme === 'dark' ? 'theme-dark' : ''}>{page === 'dashboard' || !activeDocument ? <DocumentDashboard documents={documents} theme={theme} onToggleTheme={toggleTheme} onOpenDocument={openDocument} onNewDocument={createNewDocument} onDeleteDocument={deleteDocument} /> : <AppLayout activeDocument={activeDocument} documents={documents} saveStatus={saveStatus} theme={theme} onToggleTheme={toggleTheme} onBackToDashboard={() => setPage('dashboard')} onOpenDocument={openDocument} onNewDocument={createNewDocument} onUpdateDocument={updateDocument} onDeleteDocument={deleteDocument} />}</div>
}

export default App
