import { useCallback, useEffect, useRef, useState } from 'react'
import { DocumentDashboard } from './components/documents/DocumentDashboard'
import { AppLayout } from './components/layout/AppLayout'
import { createDocument, deleteDocument as removeDocument, initializeDocumentStorage, isQuotaError, loadDocuments, saveDocument } from './lib/documentStorage'
import { removeYjsDocument } from './lib/yjsDocumentManager'
import { clearSession, createRemoteDocument, deleteRemoteDocument, login, register, savedSession, updateRemoteDocument } from './lib/apiClient'
import type { AuthenticatedUser } from './lib/apiClient'
import { AuthPanel } from './components/auth/AuthPanel'
import type { LocalDocument, SaveStatus } from './types/document'
import type { CollaborationMode, LanConnectionConfig, TransportStatus } from './types/collaboration'

type Page = 'dashboard' | 'editor'
type Theme = 'light' | 'dark'
const LAN_HOST_STORAGE_KEY = 'offlinemesh.lan-host-url'

function initialLanConfig(): LanConnectionConfig {
  try { return { hostUrl: window.localStorage.getItem(LAN_HOST_STORAGE_KEY) ?? '', accessKey: '' } } catch { return { hostUrl: '', accessKey: '' } }
}

function App() {
  const [documents, setDocuments] = useState<LocalDocument[]>([])
  const [activeDocumentId, setActiveDocumentId] = useState<string | null>(null)
  const [page, setPage] = useState<Page>('dashboard')
  const [theme, setTheme] = useState<Theme>('light')
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved')
  const [storageMessage, setStorageMessage] = useState<string | undefined>()
  const [isReady, setIsReady] = useState(false)
  const [collaborationMode, setCollaborationMode] = useState<CollaborationMode>('online')
  const [lanConfig, setLanConfig] = useState<LanConnectionConfig>(initialLanConfig)
  const [transportStatus, setTransportStatus] = useState<TransportStatus>({ state: 'local' })
  const [session, setSession] = useState(() => savedSession())
  const [authScreen, setAuthScreen] = useState(false)
  const documentsRef = useRef(documents)
  const saveTimersRef = useRef(new Map<string, number>())
  const writeQueueRef = useRef(Promise.resolve())
  const mutationVersionRef = useRef(0)

  useEffect(() => { documentsRef.current = documents }, [documents])
  useEffect(() => {
    const saveTimers = saveTimersRef.current
    let active = true
    const initialize = async () => {
      try {
        await initializeDocumentStorage()
        const loaded = await loadDocuments()
        if (!active) return
        documentsRef.current = loaded
        setDocuments(loaded)
        setActiveDocumentId(loaded[0]?.id ?? null)
      } catch (error) {
        if (active) { setSaveStatus('error'); setStorageMessage(error instanceof Error ? error.message : 'Unable to initialize local storage.') }
      } finally { if (active) setIsReady(true) }
    }
    void initialize()
    return () => { active = false; for (const timer of saveTimers.values()) window.clearTimeout(timer) }
  }, [])

  const enqueue = useCallback((operation: () => Promise<void>) => {
    const next = writeQueueRef.current.catch(() => undefined).then(operation)
    writeQueueRef.current = next.catch(() => undefined)
    return next
  }, [])

  const queueDocumentSave = useCallback(function scheduleDocumentSave(document: LocalDocument, attempt = 0, delay = 500) {
    const existingTimer = saveTimersRef.current.get(document.id)
    if (existingTimer !== undefined) window.clearTimeout(existingTimer)
    const mutationVersion = ++mutationVersionRef.current
    setSaveStatus('saving')
    setStorageMessage(undefined)
    const timer = window.setTimeout(() => {
      saveTimersRef.current.delete(document.id)
      void enqueue(async () => {
        try {
          await saveDocument(document)
          if (mutationVersionRef.current === mutationVersion) setSaveStatus('saved')
        } catch (error) {
          const message = isQuotaError(error) ? 'Your browser storage is full. Free space and try again.' : 'This change could not be saved locally. Retrying…'
          if (mutationVersionRef.current === mutationVersion) { setSaveStatus('error'); setStorageMessage(message) }
          if (!isQuotaError(error) && attempt < 2) scheduleDocumentSave(document, attempt + 1, 1200)
        }
      })
    }, delay)
    saveTimersRef.current.set(document.id, timer)
  }, [enqueue])

  const applyDocuments = useCallback((nextDocuments: LocalDocument[]) => { documentsRef.current = nextDocuments; setDocuments(nextDocuments) }, [])
  const openDocument = (document: LocalDocument) => { setActiveDocumentId(document.id); setPage('editor') }
  const createNewDocument = () => { const document = createDocument(); applyDocuments([document, ...documentsRef.current]); setActiveDocumentId(document.id); setPage('editor'); queueDocumentSave(document, 0, 0); if (session) void createRemoteDocument(session.token, document.id, document.title).catch(() => undefined) }
  const updateDocument = useCallback((id: string, updates: Pick<LocalDocument, 'title'>) => {
    let changedDocument: LocalDocument | undefined
    const nextDocuments = documentsRef.current.map((document) => {
      if (document.id !== id) return document
      changedDocument = { ...document, ...updates, updatedAt: new Date().toISOString(), localRevision: document.localRevision + 1, syncStatus: 'pending' }
      return changedDocument
    })
    applyDocuments(nextDocuments)
    if (changedDocument) { queueDocumentSave(changedDocument); if (session) void updateRemoteDocument(session.token, id, changedDocument.title).catch(() => undefined) }
  }, [applyDocuments, queueDocumentSave, session])
  const recordDocumentActivity = useCallback((id: string, preview: string) => {
    let changedDocument: LocalDocument | undefined
    const nextDocuments = documentsRef.current.map((document) => {
      if (document.id !== id) return document
      changedDocument = { ...document, preview, updatedAt: new Date().toISOString(), localRevision: document.localRevision + 1, syncStatus: 'pending' }
      return changedDocument
    })
    applyDocuments(nextDocuments)
    if (changedDocument) queueDocumentSave(changedDocument)
  }, [applyDocuments, queueDocumentSave])
  const changeCollaborationMode = useCallback((mode: CollaborationMode) => {
    setCollaborationMode(mode)
    setTransportStatus(mode === 'lan' ? { state: 'needs-address', message: 'Enter the LAN host address and access key printed by the host.' } : { state: 'local' })
  }, [])
  const changeLanConfig = useCallback((config: LanConnectionConfig) => {
    setLanConfig(config)
    try { window.localStorage.setItem(LAN_HOST_STORAGE_KEY, config.hostUrl) } catch { /* Host address is optional convenience data. */ }
  }, [])
  const updateTransportStatus = useCallback((status: TransportStatus) => setTransportStatus(status), [])
  const completeAuthentication = useCallback((nextSession: { token: string; user: AuthenticatedUser }) => { setSession(nextSession); setAuthScreen(false) }, [])
  const deleteDocument = (id: string) => {
    const document = documentsRef.current.find((item) => item.id === id)
    if (!document || !window.confirm(`Delete “${document.title}”? This cannot be undone.`)) return
    const timer = saveTimersRef.current.get(id)
    if (timer !== undefined) { window.clearTimeout(timer); saveTimersRef.current.delete(id) }
    const nextDocuments = documentsRef.current.filter((item) => item.id !== id)
    applyDocuments(nextDocuments)
    const mutationVersion = ++mutationVersionRef.current
    setSaveStatus('saving')
    void enqueue(async () => {
      try { await removeDocument(document); await removeYjsDocument(document.id); if (session) void deleteRemoteDocument(session.token, document.id).catch(() => undefined); if (mutationVersionRef.current === mutationVersion) setSaveStatus('saved') }
      catch (error) { if (mutationVersionRef.current === mutationVersion) { setSaveStatus('error'); setStorageMessage(isQuotaError(error) ? 'Your browser storage is full. The document could not be deleted.' : 'The document could not be deleted locally.') } }
    })
    if (id === activeDocumentId) { setActiveDocumentId(nextDocuments[0]?.id ?? null); setPage(nextDocuments.length ? 'editor' : 'dashboard') }
  }

  const activeDocument = documents.find((document) => document.id === activeDocumentId) ?? null
  const toggleTheme = () => setTheme((currentTheme) => currentTheme === 'light' ? 'dark' : 'light')
  if (!isReady) return <div className={theme === 'dark' ? 'theme-dark' : ''}><main className="flex min-h-screen items-center justify-center bg-[var(--desk)] px-6 text-center text-sm text-[var(--muted)]">Opening your local workspace…</main></div>
  if (authScreen) return <div className={theme === 'dark' ? 'theme-dark' : ''}><AuthPanel onLogin={async (input) => completeAuthentication(await login(input))} onRegister={async (input) => completeAuthentication(await register(input))} onOffline={() => setAuthScreen(false)} /></div>
  return <div className={theme === 'dark' ? 'theme-dark' : ''}>{page === 'dashboard' || !activeDocument ? <DocumentDashboard documents={documents} theme={theme} currentUser={session?.user} onToggleTheme={toggleTheme} onOpenDocument={openDocument} onNewDocument={createNewDocument} onDeleteDocument={deleteDocument} onAuthenticate={() => setAuthScreen(true)} onLogout={() => { clearSession(); setSession(null) }} /> : <AppLayout activeDocument={activeDocument} documents={documents} saveStatus={saveStatus} storageMessage={storageMessage} theme={theme} collaborationMode={collaborationMode} lanConfig={lanConfig} transportStatus={transportStatus} onToggleTheme={toggleTheme} onBackToDashboard={() => setPage('dashboard')} onOpenDocument={openDocument} onNewDocument={createNewDocument} onUpdateDocument={updateDocument} onDocumentActivity={recordDocumentActivity} onDeleteDocument={deleteDocument} onCollaborationModeChange={changeCollaborationMode} onLanConfigChange={changeLanConfig} onTransportStatus={updateTransportStatus} />}</div>
}

export default App
