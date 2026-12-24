import { EditorContent, useEditor } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import TextAlign from '@tiptap/extension-text-align'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import { MoreHorizontal } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { Editor } from '@tiptap/core'
import type { LocalDocument } from '../../types/document'

interface DocumentCanvasProps { document: LocalDocument; onContentChange: (content: LocalDocument['content']) => void; onEditorReady: (editor: Editor | null) => void }

export function DocumentCanvas({ document, onContentChange, onEditorReady }: DocumentCanvasProps) {
  const currentDocumentId = useRef(document.id)
  const onContentChangeRef = useRef(onContentChange)
  useEffect(() => { onContentChangeRef.current = onContentChange }, [onContentChange])
  const editor = useEditor({ extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: false, underline: false }), Underline, TextAlign.configure({ types: ['heading', 'paragraph'] }), Link.configure({ openOnClick: false, HTMLAttributes: { class: 'editor-link' } }), Placeholder.configure({ placeholder: 'Start writing…' })], content: document.content, editorProps: { attributes: { class: 'editor-surface paper-copy' } }, onUpdate: ({ editor: currentEditor }) => onContentChangeRef.current(currentEditor.getJSON()) })

  useEffect(() => { onEditorReady(editor); return () => onEditorReady(null) }, [editor, onEditorReady])
  useEffect(() => { if (editor && currentDocumentId.current !== document.id) { editor.commands.setContent(document.content, { emitUpdate: false }); currentDocumentId.current = document.id } }, [document.content, document.id, editor])

  return <main className="min-w-0 flex-1 overflow-auto bg-[var(--desk)] px-3 py-6 sm:px-8 sm:py-10"><article className="mx-auto min-h-[68rem] w-full max-w-4xl border border-[var(--border)] bg-[var(--paper)] px-7 py-12 shadow-[0_3px_12px_rgba(43,33,27,0.08)] sm:px-16 sm:py-18 lg:px-24" aria-label="Document editor"><div className="flex items-center justify-between border-b border-[var(--border)] pb-5"><span className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">Local draft</span><button type="button" className="icon-button size-8" aria-label="More document options"><MoreHorizontal size={18} /></button></div><EditorContent editor={editor} className="mt-10 max-w-2xl text-[var(--ink)]" /></article></main>
}
