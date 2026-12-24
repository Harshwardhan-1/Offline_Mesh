import { EditorContent, useEditor } from '@tiptap/react'
import Collaboration from '@tiptap/extension-collaboration'
import CollaborationCaret from '@tiptap/extension-collaboration-caret'
import { MoreHorizontal } from 'lucide-react'
import { Component, useEffect, useMemo, useRef, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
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

// Class wrapper prevents Tiptap's mergeDeep from recursively cloning plain-object providers
class CaretProviderAdapter {
  awareness: Awareness
  constructor(awareness: Awareness) {
    this.awareness = awareness
  }
}

interface EditorErrorBoundaryProps {
  resetKey: string
  children: ReactNode
}

interface EditorErrorBoundaryState {
  error: Error | null
  componentStack: string
}

class EditorErrorBoundary extends Component<EditorErrorBoundaryProps, EditorErrorBoundaryState> {
  state: EditorErrorBoundaryState = { error: null, componentStack: '' }

  static getDerivedStateFromError(error: Error): EditorErrorBoundaryState {
    return { error, componentStack: '' }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('CollaborativeEditor crash:', error, info.componentStack)
    this.setState({ componentStack: info.componentStack ?? '' })
  }

  componentDidUpdate(prevProps: EditorErrorBoundaryProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null, componentStack: '' })
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="mt-10 rounded-lg border border-red-500/50 bg-red-500/10 p-4 text-xs text-[var(--ink)]">
          <p className="font-semibold">
            {this.state.error.name}: {this.state.error.message}
          </p>
          <pre className="mt-3 max-h-80 overflow-auto whitespace-pre-wrap break-all font-mono">
            {this.state.error.stack ?? 'No stack trace available'}
          </pre>
          {this.state.componentStack ? (
            <pre className="mt-3 max-h-40 overflow-auto whitespace-pre-wrap font-mono opacity-80">
              {this.state.componentStack}
            </pre>
          ) : null}
        </div>
      )
    }
    return this.props.children
  }
}

interface DocumentCanvasProps {
  document: LocalDocument
  collaborationMode: CollaborationMode
  lanConfig: LanConnectionConfig
  onDocumentActivity: (preview: string) => void
  onEditorReady: (editor: Editor | null) => void
  onTransportStatus: (status: TransportStatus) => void
  onAwarenessChange: (awareness?: Awareness) => void
}

interface SessionState {
  documentId: string
  session: YjsDocumentSession | null
  error: string | null
}

export function DocumentCanvas({
  document,
  collaborationMode,
  lanConfig,
  onDocumentActivity,
  onEditorReady,
  onTransportStatus,
  onAwarenessChange,
}: DocumentCanvasProps) {
  const [sessionState, setSessionState] = useState<SessionState>({
    documentId: document.id,
    session: null,
    error: null,
  })
  const [lanConnection, setLanConnection] = useState<LanCollaborationConnection | null>(null)
  const documentRef = useRef(document)
  const onTransportStatusRef = useRef(onTransportStatus)

  useEffect(() => {
    documentRef.current = document
  }, [document])

  useEffect(() => {
    onTransportStatusRef.current = onTransportStatus
  }, [onTransportStatus])

  useEffect(() => {
    let active = true
    const initialDocument = documentRef.current
    void acquireYjsDocument(initialDocument)
      .then((nextSession) => {
        if (active) {
          setSessionState({ documentId: initialDocument.id, session: nextSession, error: null })
        } else {
          void releaseYjsDocument(initialDocument.id)
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setSessionState({
            documentId: initialDocument.id,
            session: null,
            error: reason instanceof Error ? reason.message : 'Unable to restore this local document.',
          })
        }
      })
    return () => {
      active = false
      void releaseYjsDocument(initialDocument.id)
    }
  }, [document.id])

  const session = sessionState.documentId === document.id ? sessionState.session : null

  useEffect(() => {
    if (!session || collaborationMode !== 'lan') {
      onTransportStatusRef.current({ state: 'local' })
      return
    }
    if (!normalizeLanHostUrl(lanConfig.hostUrl) || !lanConfig.accessKey.trim()) {
      onTransportStatusRef.current({
        state: 'needs-address',
        message: 'Enter the LAN host address and access key printed by the host.',
      })
      return
    }
    let active = true
    try {
      const connection = createLanCollaborationConnection(document.id, session.ydoc, lanConfig)
      const { provider } = connection
      const setStatus = (status: TransportStatus) => {
        if (active) onTransportStatusRef.current(status)
      }
      const onStatus = ({ status }: { status: 'connected' | 'connecting' | 'disconnected' }) =>
        setStatus(
          status === 'connected'
            ? { state: 'connected' }
            : status === 'connecting'
              ? { state: 'connecting' }
              : {
                  state: 'reconnecting',
                  message: 'LAN host connection dropped. Retrying while local edits remain safe.',
                },
        )
      const onSync = (synced: boolean) => {
        if (synced) setStatus({ state: 'connected' })
      }
      const onError = () =>
        setStatus({
          state: 'error',
          message:
            'Unable to reach this LAN host. Check the address, access key, firewall, and shared Wi-Fi or hotspot.',
        })

      provider.on('status', onStatus)
      provider.on('sync', onSync)
      provider.on('connection-error', onError)
      queueMicrotask(() => {
        if (active) setLanConnection(connection)
      })
      onTransportStatusRef.current({ state: 'connecting' })

      return () => {
        active = false
        provider.off('status', onStatus)
        provider.off('sync', onSync)
        provider.off('connection-error', onError)
        connection.destroy()
        setLanConnection(null)
      }
    } catch (error) {
      onTransportStatusRef.current({
        state: 'error',
        message: error instanceof Error ? error.message : 'Unable to configure LAN collaboration.',
      })
    }
  }, [collaborationMode, document.id, lanConfig.hostUrl, lanConfig.accessKey, session])

  const activeState = sessionState.documentId === document.id ? sessionState : null
  const provider: CollaborationProvider | undefined = lanConnection?.provider ?? session?.provider
  const editorKey = `${document.id}:${lanConnection ? 'lan' : 'local'}`

  return (
    <main className="min-w-0 flex-1 overflow-auto bg-[var(--desk)] px-3 py-6 sm:px-8 sm:py-10">
      <article
        className="mx-auto min-h-[68rem] w-full max-w-4xl border border-[var(--border)] bg-[var(--paper)] px-7 py-12 shadow-[0_3px_12px_rgba(43,33,27,0.08)] sm:px-16 sm:py-18 lg:px-24"
        aria-label="Document editor"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-5">
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            {collaborationMode === 'lan' ? 'LAN collaborative draft' : 'Local collaborative draft'}
          </span>
          <button type="button" className="icon-button size-8" aria-label="More document options">
            <MoreHorizontal size={18} />
          </button>
        </div>
        {activeState?.error ? (
          <p className="mt-10 rounded-lg border border-[var(--accent)] bg-[var(--chrome)] p-4 text-sm text-[var(--ink)]">
            {activeState.error}
          </p>
        ) : activeState?.session && provider ? (
          <EditorErrorBoundary resetKey={editorKey}>
            <CollaborativeEditor
              key={editorKey}
              session={activeState.session}
              provider={provider}
              onDocumentActivity={onDocumentActivity}
              onEditorReady={onEditorReady}
              onAwarenessChange={onAwarenessChange}
            />
          </EditorErrorBoundary>
        ) : (
          <p className="mt-10 text-sm text-[var(--muted)]">Restoring your local document…</p>
        )}
      </article>
    </main>
  )
}

interface CollaborativeEditorProps {
  session: YjsDocumentSession
  provider: CollaborationProvider
  onDocumentActivity: (preview: string) => void
  onEditorReady: (editor: Editor | null) => void
  onAwarenessChange: (awareness?: Awareness) => void
}

function CollaborativeEditor({
  session,
  provider,
  onDocumentActivity,
  onEditorReady,
  onAwarenessChange,
}: CollaborativeEditorProps) {
  const onDocumentActivityRef = useRef(onDocumentActivity)
  const onEditorReadyRef = useRef(onEditorReady)
  const onAwarenessChangeRef = useRef(onAwarenessChange)

  useEffect(() => {
    onDocumentActivityRef.current = onDocumentActivity
  }, [onDocumentActivity])

  useEffect(() => {
    onEditorReadyRef.current = onEditorReady
  }, [onEditorReady])

  useEffect(() => {
    onAwarenessChangeRef.current = onAwarenessChange
  }, [onAwarenessChange])

  const extensions = useMemo(() => {
    const base = [
      ...createBaseEditorExtensions(),
      Collaboration.configure({ document: session.ydoc, field: 'content' }),
    ]

    if (provider?.awareness) {
      const localUser =
        (provider.awareness.getLocalState()?.user as { name: string; color: string } | undefined) ?? {
          name: 'Collaborator',
          color: '#2563eb',
        }
      base.push(
        CollaborationCaret.configure({
          provider: new CaretProviderAdapter(provider.awareness),
          user: { name: localUser.name, color: localUser.color },
        }),
      )
    }

    return base
  }, [provider, session.ydoc])

  const editor = useEditor({
    extensions,
    editorProps: { attributes: { class: 'editor-surface paper-copy' } },
  })

  useParagraphConflictTracking(editor, session.ydoc, session.documentId)

  useEffect(() => {
    onEditorReadyRef.current(editor)
    return () => onEditorReadyRef.current(null)
  }, [editor])

  useEffect(() => {
    onAwarenessChangeRef.current(provider.awareness)
    return () => onAwarenessChangeRef.current(undefined)
  }, [provider.awareness])

  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    const handleUpdate = () => {
      onDocumentActivityRef.current(editor.getText().replace(/\s+/g, ' ').trim() || 'Empty document')
    }
    editor.on('update', handleUpdate)
    return () => {
      editor.off('update', handleUpdate)
    }
  }, [editor])

  useEffect(() => {
    if (!editor || editor.isDestroyed) return
    const applyHighlights = () => {
      if (editor.isDestroyed) return
      const states = new Map(
        readConflicts(session.ydoc)
          .filter((conflict) => conflict.status === 'open')
          .map((conflict) => [conflict.paragraphId, 'open']),
      )
      editor.commands.command(({ tr, state }) => {
        let changed = false
        state.doc.descendants((node, position) => {
          if (node.type.name !== 'paragraph' || !node.attrs.paragraphId) return
          const nextState = states.get(node.attrs.paragraphId) ?? null
          if (node.attrs.conflictState !== nextState) {
            tr.setNodeMarkup(position, undefined, { ...node.attrs, conflictState: nextState }, node.marks)
            changed = true
          }
        })
        if (changed) {
          tr.setMeta('paragraphIdentityApplied', true)
          tr.setMeta('addToHistory', false)
        }
        return changed
      })
    }
    applyHighlights()
    return observeConflicts(session.ydoc, applyHighlights)
  }, [editor, session.ydoc])

  return (
    <>
      <EditorContent editor={editor} className="mt-10 max-w-2xl text-[var(--ink)]" />
      {editor ? <ConflictReviewPanel document={session.ydoc} editor={editor} /> : null}
    </>
  )
}