// import { Node, mergeAttributes } from '@tiptap/core'
// import type { Editor } from '@tiptap/core'
// import { Plugin, PluginKey } from '@tiptap/pm/state'

// const PARAGRAPH_IDENTITY_META = 'paragraphIdentityApplied'
// const paragraphIdentityPluginKey = new PluginKey('paragraphIdentity')

// function paragraphId(): string {
//   return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
//     ? crypto.randomUUID()
//     : `paragraph-${Date.now()}-${Math.random().toString(36).slice(2)}`
// }

// export const ParagraphIdentity = Node.create({
//   name: 'paragraph',
//   group: 'block',
//   content: 'inline*',
//   parseHTML() {
//     return [{ tag: 'p' }]
//   },
//   renderHTML({ HTMLAttributes }) {
//     return ['p', mergeAttributes(HTMLAttributes), 0]
//   },
//   addAttributes() {
//     return {
//       paragraphId: {
//         default: null,
//         parseHTML: (element) => element.getAttribute('data-paragraph-id'),
//         renderHTML: (attributes) =>
//           attributes.paragraphId ? { 'data-paragraph-id': attributes.paragraphId } : {},
//       },
//       conflictState: {
//         default: null,
//         parseHTML: (element) => element.getAttribute('data-conflict-state'),
//         renderHTML: (attributes) =>
//           attributes.conflictState ? { 'data-conflict-state': attributes.conflictState } : {},
//       },
//     }
//   },
//   addProseMirrorPlugins() {
//     return [
//       new Plugin({
//         key: paragraphIdentityPluginKey,
//         appendTransaction: (transactions, _oldState, state) => {
//           // Skip if doc didn't change, or if this is our own transaction or a Yjs remote sync
//           if (!transactions.some((tr) => tr.docChanged)) return null
//           if (
//             transactions.some(
//               (tr) => tr.getMeta(PARAGRAPH_IDENTITY_META) || tr.getMeta('y-sync$'),
//             )
//           ) {
//             return null
//           }

//           const transaction = state.tr
//           let changed = false

//           state.doc.descendants((node, position) => {
//             if (node.type.name !== 'paragraph' || node.attrs.paragraphId) return
//             transaction.setNodeMarkup(
//               position,
//               undefined,
//               { ...node.attrs, paragraphId: paragraphId() },
//               node.marks,
//             )
//             changed = true
//           })

//           if (!changed) return null

//           transaction.setMeta(PARAGRAPH_IDENTITY_META, true)
//           transaction.setMeta('addToHistory', false)
//           return transaction
//         },
//       }),
//     ]
//   },
// })

// export function ensureParagraphIdentities(editor: Editor): void {
//   if (editor.isDestroyed) return

//   let needsUpdate = false
//   editor.state.doc.descendants((node) => {
//     if (node.type.name === 'paragraph' && !node.attrs.paragraphId) {
//       needsUpdate = true
//       return false
//     }
//     return undefined
//   })

//   if (!needsUpdate) return

//   editor.commands.command(({ tr, state }) => {
//     let changed = false
//     state.doc.descendants((node, position) => {
//       if (node.type.name === 'paragraph' && !node.attrs.paragraphId) {
//         tr.setNodeMarkup(
//           position,
//           undefined,
//           { ...node.attrs, paragraphId: paragraphId() },
//           node.marks,
//         )
//         changed = true
//       }
//     })
//     if (changed) {
//       tr.setMeta(PARAGRAPH_IDENTITY_META, true)
//       tr.setMeta('addToHistory', false)
//     }
//     return changed
//   })
// }

import { Node, mergeAttributes } from '@tiptap/core'
import type { Editor } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'

const PARAGRAPH_IDENTITY_META = 'paragraphIdentityApplied'
const paragraphIdentityPluginKey = new PluginKey('paragraphIdentity')

function paragraphId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `paragraph-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export const ParagraphIdentity = Node.create({
  name: 'paragraph',
  priority: 1000,
  group: 'block',
  content: 'inline*',
  parseHTML() {
    return [{ tag: 'p' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['p', mergeAttributes(HTMLAttributes), 0]
  },
  addAttributes() {
    return {
      paragraphId: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-paragraph-id'),
        renderHTML: (attributes) =>
          attributes.paragraphId ? { 'data-paragraph-id': attributes.paragraphId } : {},
      },
      conflictState: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-conflict-state'),
        renderHTML: (attributes) =>
          attributes.conflictState ? { 'data-conflict-state': attributes.conflictState } : {},
      },
    }
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: paragraphIdentityPluginKey,
        appendTransaction: (transactions, _oldState, state) => {
          if (!transactions.some((tr) => tr.docChanged)) return null
          if (
            transactions.some(
              (tr) => tr.getMeta(PARAGRAPH_IDENTITY_META) || tr.getMeta('y-sync$'),
            )
          ) {
            return null
          }

          const transaction = state.tr
          let changed = false

          state.doc.descendants((node, position) => {
            if (node.type.name !== 'paragraph' || node.attrs.paragraphId) return
            transaction.setNodeMarkup(
              position,
              undefined,
              { ...node.attrs, paragraphId: paragraphId() },
              node.marks,
            )
            changed = true
          })

          if (!changed) return null

          transaction.setMeta(PARAGRAPH_IDENTITY_META, true)
          transaction.setMeta('addToHistory', false)
          return transaction
        },
      }),
    ]
  },
})

export function ensureParagraphIdentities(editor: Editor): void {
  if (editor.isDestroyed) return

  let needsUpdate = false
  editor.state.doc.descendants((node) => {
    if (node.type.name === 'paragraph' && !node.attrs.paragraphId) {
      needsUpdate = true
      return false
    }
    return undefined
  })

  if (!needsUpdate) return

  editor.commands.command(({ tr, state }) => {
    let changed = false
    state.doc.descendants((node, position) => {
      if (node.type.name === 'paragraph' && !node.attrs.paragraphId) {
        tr.setNodeMarkup(
          position,
          undefined,
          { ...node.attrs, paragraphId: paragraphId() },
          node.marks,
        )
        changed = true
      }
    })
    if (changed) {
      tr.setMeta(PARAGRAPH_IDENTITY_META, true)
      tr.setMeta('addToHistory', false)
    }
    return changed
  })
}