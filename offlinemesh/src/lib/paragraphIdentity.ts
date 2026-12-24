import { Node, mergeAttributes } from '@tiptap/core'
import type { Editor } from '@tiptap/core'
import { Plugin } from '@tiptap/pm/state'

function paragraphId(): string { return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `paragraph-${Date.now()}-${Math.random().toString(36).slice(2)}` }

export const ParagraphIdentity = Node.create({
  name: 'paragraph',
  group: 'block',
  content: 'inline*',
  parseHTML() { return [{ tag: 'p' }] },
  renderHTML({ HTMLAttributes }) { return ['p', mergeAttributes(HTMLAttributes), 0] },
  addAttributes() {
    return {
      paragraphId: { default: null, parseHTML: (element) => element.getAttribute('data-paragraph-id'), renderHTML: (attributes) => attributes.paragraphId ? { 'data-paragraph-id': attributes.paragraphId } : {} },
      conflictState: { default: null, parseHTML: (element) => element.getAttribute('data-conflict-state'), renderHTML: (attributes) => attributes.conflictState ? { 'data-conflict-state': attributes.conflictState } : {} },
    }
  },
  addProseMirrorPlugins() {
    return [new Plugin({
      appendTransaction: (transactions, _oldState, state) => {
        if (!transactions.some((transaction) => transaction.docChanged)) return null
        let transaction = state.tr
        let changed = false
        state.doc.descendants((node, position) => {
          if (node.type.name !== 'paragraph' || node.attrs.paragraphId) return
          transaction = transaction.setNodeMarkup(position, undefined, { ...node.attrs, paragraphId: paragraphId() }, node.marks)
          changed = true
        })
        return changed ? transaction : null
      },
    })]
  },
})

export function ensureParagraphIdentities(editor: Editor): void {
  editor.commands.command(({ tr }) => {
    let changed = false
    editor.state.doc.descendants((node, position) => {
      if (node.type.name === 'paragraph' && !node.attrs.paragraphId) { tr.setNodeMarkup(position, undefined, { ...node.attrs, paragraphId: paragraphId() }, node.marks); changed = true }
    })
    return changed
  })
}
