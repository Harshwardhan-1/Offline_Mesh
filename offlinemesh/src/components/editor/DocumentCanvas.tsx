import { EditorContent, useEditor } from '@tiptap/react'
import Collaboration from '@tiptap/extension-collaboration'
import CollaborationCaret from '@tiptap/extension-collaboration-caret'
import { MoreHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import type { Awareness } from 'y-protocols/awareness'
import { createBaseEditorExtensions } from '../../lib/editorExtensions'
import { observeConflicts, readConflicts } from '../../lib/conflictEngine'
import { createLanCollaborationConnection, normalizeLanHostUrl } from '../../lib/lanCollaboration'
import type { CollaborationProvider, LanCollaborationConnection } from '../../lib/lanCollaboration'
import { acquireYjsDocument, releaseYjsDocument } from '../../lib/yjsDocumentManager'
import type { YjsDocumentSession } from '../../lib/yjsDocumentManager'
import type { LocalDocument } from '../../types/document'
import type { CollaborationMode, LanConnectionConfig, TransportStatus } from '../../types/collaboration'
import { ConflictReviewPanel } from '../conflicts/ConflictReviewPanel'
import { useParagraphConflictTracking } from './useParagraphConflictTracking'

interface DocumentCanvasProps { document: LocalDocument; collaborationMode: CollaborationMode; lanConfig: LanConnectionConfig; onDocumentActivity: (preview: string) => void; onEditorReady: (editor: Editor | null) => void; onTransportStatus: (status: TransportStatus) => void; onAwarenessChange: (awareness?: Awareness) => void }
interface SessionState { documentId: string; session: YjsDocumentSession | null; error: string | null }

export function DocumentCanvas({ document, collaborationMode, lanConfig, onDocumentActivity, onEditorReady, onTransportStatus, onAwarenessChange }: DocumentCanvasProps) {
  const [sessionState, setSessionState] = useState<SessionState>({ documentId: document.id, session: null, error: null })
  const [lanConnection, setLanConnection] = useState<LanCollaborationConnection | null>(null)
  const documentRef = useRef(document)
  useEffect(() => { documentRef.current = document }, [document])

  useEffect(() => {
    let active = true
    const initialDocument = documentRef.current
    void acquireYjsDocument(initialDocument).then((nextSession) => { if (active) setSessionState({ documentId: initialDocument.id, session: nextSession, error: null }); else void releaseYjsDocument(initialDocument.id) }).catch((reason: unknown) => { if (active) setSessionState({ documentId: initialDocument.id, session: null, error: reason instanceof Error ? reason.message : 'Unable to restore this local document.' }) })
    return () => { active = false; void releaseYjsDocument(initialDocument.id) }
  }, [document.id])

  const session = sessionState.documentId === document.id ? sessionState.session : null
  useEffect(() => {
    if (!session || collaborationMode !== 'lan') {
      onTransportStatus({ state: 'local' })
      return
    }
    if (!normalizeLanHostUrl(lanConfig.hostUrl) || !lanConfig.accessKey.trim()) {
      onTransportStatus({ state: 'needs-address', message: 'Enter the LAN host address and access key printed by the host.' })
      return
    }
    let active = true
    try {
      const connection = createLanCollaborationConnection(document.id, session.ydoc, lanConfig)
      const { provider } = connection
      const setStatus = (status: TransportStatus) => { if (active) onTransportStatus(status) }
      const onStatus = ({ status }: { status: 'connected' | 'connecting' | 'disconnected' }) => setStatus(status === 'connected' ? { state: 'connected' } : status === 'connecting' ? { state: 'connecting' } : { state: 'reconnecting', message: 'LAN host connection dropped. Retrying while local edits remain safe.' })
      const onSync = (synced: boolean) => { if (synced) setStatus({ state: 'connected' }) }
      const onError = () => setStatus({ state: 'error', message: 'Unable to reach this LAN host. Check the address, access key, firewall, and shared Wi-Fi or hotspot.' })
      provider.on('status', onStatus)
      provider.on('sync', onSync)
      provider.on('connection-error', onError)
      queueMicrotask(() => { if (active) setLanConnection(connection) })
      onTransportStatus({ state: 'connecting' })
      return () => { active = false; provider.off('status', onStatus); provider.off('sync', onSync); provider.off('connection-error', onError); connection.destroy(); setLanConnection(null) }
    } catch (error) {
      onTransportStatus({ state: 'error', message: error instanceof Error ? error.message : 'Unable to configure LAN collaboration.' })
    }
  }, [collaborationMode, document.id, lanConfig, onTransportStatus, session])

  const activeState = sessionState.documentId === document.id ? sessionState : null
  const provider: CollaborationProvider | undefined = lanConnection?.provider ?? session?.provider
  return <main className="min-w-0 flex-1 overflow-auto bg-[var(--desk)] px-3 py-6 sm:px-8 sm:py-10"><article className="mx-auto min-h-[68rem] w-full max-w-4xl border border-[var(--border)] bg-[var(--paper)] px-7 py-12 shadow-[0_3px_12px_rgba(43,33,27,0.08)] sm:px-16 sm:py-18 lg:px-24" aria-label="Document editor"><div className="flex items-center justify-between border-b border-[var(--border)] pb-5"><span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">{collaborationMode === 'lan' ? 'LAN collaborative draft' : 'Local collaborative draft'}</span><button type="button" className="icon-button size-8" aria-label="More document options"><MoreHorizontal size={18} /></button></div>{activeState?.error ? <p className="mt-10 rounded-lg border border-[var(--accent)] bg-[var(--chrome)] p-4 text-sm text-[var(--ink)]">{activeState.error}</p> : activeState?.session && provider ? <CollaborativeEditor key={`${document.id}:${lanConnection ? 'lan' : 'local'}`} session={activeState.session} provider={provider} onDocumentActivity={onDocumentActivity} onEditorReady={onEditorReady} onAwarenessChange={onAwarenessChange} /> : <p className="mt-10 text-sm text-[var(--muted)]">Restoring your local document…</p>}</article></main>
}

interface CollaborativeEditorProps { session: YjsDocumentSession; provider: CollaborationProvider; onDocumentActivity: (preview: string) => void; onEditorReady: (editor: Editor | null) => void; onAwarenessChange: (awareness?: Awareness) => void }

function CollaborativeEditor({ session, provider, onDocumentActivity, onEditorReady, onAwarenessChange }: CollaborativeEditorProps) {
  const editor = useEditor({ extensions: [...createBaseEditorExtensions(), Collaboration.configure({ document: session.ydoc, field: 'content' }), CollaborationCaret.configure({ provider, user: provider.awareness.getLocalState()?.user as { name: string; color: string } })], editorProps: { attributes: { class: 'editor-surface paper-copy' } } })
  useParagraphConflictTracking(editor, session.ydoc, session.documentId)
  useEffect(() => { onEditorReady(editor); return () => onEditorReady(null) }, [editor, onEditorReady])
  useEffect(() => { onAwarenessChange(provider.awareness); return () => onAwarenessChange(undefined) }, [onAwarenessChange, provider.awareness])
  useEffect(() => { if (!editor) return; const handleUpdate = () => onDocumentActivity(editor.getText().replace(/\s+/g, ' ').trim() || 'Empty document'); editor.on('update', handleUpdate); return () => { editor.off('update', handleUpdate) } }, [editor, onDocumentActivity])
  useEffect(() => {
    if (!editor) return
    const applyHighlights = () => {
      const states = new Map(readConflicts(session.ydoc).filter((conflict) => conflict.status === 'open').map((conflict) => [conflict.paragraphId, 'open']))
      editor.commands.command(({ tr, state }) => {
        let changed = false
        state.doc.descendants((node, position) => {
          if (node.type.name !== 'paragraph' || !node.attrs.paragraphId) return
          const nextState = states.get(node.attrs.paragraphId) ?? null
          if (node.attrs.conflictState !== nextState) { tr.setNodeMarkup(position, undefined, { ...node.attrs, conflictState: nextState }, node.marks); changed = true }
        })
        return changed
      })
    }
    applyHighlights()
    return observeConflicts(session.ydoc, applyHighlights)
  }, [editor, session.ydoc])
  return <><EditorContent editor={editor} className="mt-10 max-w-2xl text-[var(--ink)]" />{editor ? <ConflictReviewPanel document={session.ydoc} editor={editor} /> : null}</>
}
