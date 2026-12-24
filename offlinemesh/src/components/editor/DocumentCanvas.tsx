import { EditorContent, useEditor } from '@tiptap/react'
import Collaboration from '@tiptap/extension-collaboration'
import CollaborationCaret from '@tiptap/extension-collaboration-caret'
import { MoreHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Editor } from '@tiptap/core'
import { createBaseEditorExtensions } from '../../lib/editorExtensions'
import { acquireYjsDocument, releaseYjsDocument } from '../../lib/yjsDocumentManager'
import type { YjsDocumentSession } from '../../lib/yjsDocumentManager'
import type { LocalDocument } from '../../types/document'

interface DocumentCanvasProps { document: LocalDocument; onDocumentActivity: (preview: string) => void; onEditorReady: (editor: Editor | null) => void }
interface SessionState { documentId: string; session: YjsDocumentSession | null; error: string | null }

export function DocumentCanvas({ document, onDocumentActivity, onEditorReady }: DocumentCanvasProps) {
  const [sessionState, setSessionState] = useState<SessionState>({ documentId: document.id, session: null, error: null })
  const documentRef = useRef(document)
  useEffect(() => { documentRef.current = document }, [document])

  useEffect(() => {
    let active = true
    const initialDocument = documentRef.current
    void acquireYjsDocument(initialDocument).then((nextSession) => { if (active) setSessionState({ documentId: initialDocument.id, session: nextSession, error: null }); else void releaseYjsDocument(initialDocument.id) }).catch((reason: unknown) => { if (active) setSessionState({ documentId: initialDocument.id, session: null, error: reason instanceof Error ? reason.message : 'Unable to restore this local document.' }) })
    return () => { active = false; void releaseYjsDocument(initialDocument.id) }
  }, [document.id])

  const activeState = sessionState.documentId === document.id ? sessionState : null
  return <main className="min-w-0 flex-1 overflow-auto bg-[var(--desk)] px-3 py-6 sm:px-8 sm:py-10"><article className="mx-auto min-h-[68rem] w-full max-w-4xl border border-[var(--border)] bg-[var(--paper)] px-7 py-12 shadow-[0_3px_12px_rgba(43,33,27,0.08)] sm:px-16 sm:py-18 lg:px-24" aria-label="Document editor"><div className="flex items-center justify-between border-b border-[var(--border)] pb-5"><span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">Local collaborative draft</span><button type="button" className="icon-button size-8" aria-label="More document options"><MoreHorizontal size={18} /></button></div>{activeState?.error ? <p className="mt-10 rounded-lg border border-[var(--accent)] bg-[var(--chrome)] p-4 text-sm text-[var(--ink)]">{activeState.error}</p> : activeState?.session ? <CollaborativeEditor key={document.id} session={activeState.session} onDocumentActivity={onDocumentActivity} onEditorReady={onEditorReady} /> : <p className="mt-10 text-sm text-[var(--muted)]">Restoring your local document…</p>}</article></main>
}

interface CollaborativeEditorProps { session: YjsDocumentSession; onDocumentActivity: (preview: string) => void; onEditorReady: (editor: Editor | null) => void }

function CollaborativeEditor({ session, onDocumentActivity, onEditorReady }: CollaborativeEditorProps) {
  const editor = useEditor({ extensions: [...createBaseEditorExtensions(), Collaboration.configure({ document: session.ydoc, field: 'content' }), CollaborationCaret.configure({ provider: session.provider, user: { name: 'Local guest', color: '#C85A32' } })], editorProps: { attributes: { class: 'editor-surface paper-copy' } } })

  useEffect(() => { onEditorReady(editor); return () => onEditorReady(null) }, [editor, onEditorReady])
  useEffect(() => {
    if (!editor) return
    const handleUpdate = () => onDocumentActivity(editor.getText().replace(/\s+/g, ' ').trim() || 'Empty document')
    editor.on('update', handleUpdate)
    return () => { editor.off('update', handleUpdate) }
  }, [editor, onDocumentActivity])

  return <EditorContent editor={editor} className="mt-10 max-w-2xl text-[var(--ink)]" />
}
