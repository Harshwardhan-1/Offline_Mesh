import { useEffect, useRef } from 'react'
import type { Editor } from '@tiptap/core'
import type * as Y from 'yjs'
import { recordParagraphCandidate } from '../../lib/conflictEngine'
import { localCollaboratorIdentity } from '../../lib/collaboratorIdentity'
import { ensureParagraphIdentities } from '../../lib/paragraphIdentity'

interface ParagraphSnapshot {
  id: string
  content: string
}

function selectedParagraph(editor: Editor): ParagraphSnapshot | undefined {
  const { $from } = editor.state.selection
  for (let depth = $from.depth; depth >= 0; depth -= 1) {
    const node = $from.node(depth)
    if (node.type.name === 'paragraph' && typeof node.attrs.paragraphId === 'string') {
      return { id: node.attrs.paragraphId, content: node.textContent }
    }
  }
  return undefined
}

function currentParagraph(editor: Editor, paragraphId: string): string | undefined {
  let content: string | undefined
  editor.state.doc.descendants((node) => {
    if (node.type.name === 'paragraph' && node.attrs.paragraphId === paragraphId) {
      content = node.textContent
      return false
    }
    return undefined
  })
  return content
}

export function useParagraphConflictTracking(
  editor: Editor | null,
  document: Y.Doc,
  documentId: string,
) {
  const baseline = useRef<ParagraphSnapshot | undefined>(undefined)
  const hasLocalEdit = useRef(false)

  useEffect(() => {
    if (!editor || editor.isDestroyed) return

    let cancelled = false
    const frameId = requestAnimationFrame(() => {
      if (!cancelled && !editor.isDestroyed) {
        ensureParagraphIdentities(editor)
      }
    })

    const flush = () => {
      const snapshot = baseline.current
      const editedLocally = hasLocalEdit.current
      baseline.current = undefined
      hasLocalEdit.current = false
      if (!snapshot || !editedLocally || editor.isDestroyed) return
      const content = currentParagraph(editor, snapshot.id)
      if (content !== undefined && content !== snapshot.content) {
        const identity = localCollaboratorIdentity()
        recordParagraphCandidate(document, {
          documentId,
          paragraphId: snapshot.id,
          baselineContent: snapshot.content,
          content,
          author: { id: identity.id, name: identity.name },
        })
      }
    }

    const onTransaction = ({ transaction }: { transaction: { docChanged: boolean; getMeta: (key: string) => unknown } }) => {
      if (!transaction.docChanged) return
      if (transaction.getMeta('y-sync$') || transaction.getMeta('paragraphIdentityApplied')) return
      hasLocalEdit.current = true
    }

    const capture = () => {
      if (editor.isDestroyed) return
      const next = selectedParagraph(editor)
      if (!next) return
      if (baseline.current?.id !== next.id) {
        flush()
        baseline.current = next
      }
    }

    editor.on('focus', capture)
    editor.on('selectionUpdate', capture)
    editor.on('transaction', onTransaction)
    editor.on('blur', flush)

    return () => {
      cancelled = true
      cancelAnimationFrame(frameId)
      editor.off('focus', capture)
      editor.off('selectionUpdate', capture)
      editor.off('transaction', onTransaction)
      editor.off('blur', flush)
      flush()
    }
  }, [document, documentId, editor])
}