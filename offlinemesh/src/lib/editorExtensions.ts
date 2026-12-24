import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import TextAlign from '@tiptap/extension-text-align'
import Underline from '@tiptap/extension-underline'
import StarterKit from '@tiptap/starter-kit'
import type { Extensions } from '@tiptap/core'
import { ParagraphIdentity } from './paragraphIdentity'

export function createBaseEditorExtensions(): Extensions {
  return [
    StarterKit.configure({
      undoRedo: false,
      heading: { levels: [1, 2, 3] },
      link: false,
      underline: false,
      paragraph: false,
    }),
    Underline,
    ParagraphIdentity,
    TextAlign.configure({ types: ['heading', 'paragraph'] }),
    Link.configure({ openOnClick: false, HTMLAttributes: { class: 'editor-link' } }),
    Placeholder.configure({ placeholder: 'Start writing…' }),
  ]
}
