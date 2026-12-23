import { AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, ChevronDown, Heading1, Heading2, Heading3, Italic, Link, List, ListOrdered, Pilcrow, Underline, Unlink } from 'lucide-react'
import type { Editor } from '@tiptap/core'
import type { LucideIcon } from 'lucide-react'

interface FormattingToolbarProps { editor: Editor | null }
interface Control { icon: LucideIcon; label: string; action: () => void; active: boolean; disabled: boolean }

const separator = <span aria-hidden="true" className="mx-1 h-5 w-px bg-[var(--border)]" />

export function FormattingToolbar({ editor }: FormattingToolbarProps) {
  const buttonClass = (active: boolean, disabled: boolean) => `toolbar-button inline-flex size-9 items-center justify-center rounded-md transition-colors ${active ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--muted)]'} ${disabled ? 'cursor-not-allowed opacity-35' : ''}`
  const controls: Control[] = editor ? [
    { icon: Heading1, label: 'Heading 1', action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), active: editor.isActive('heading', { level: 1 }), disabled: !editor.can().chain().focus().toggleHeading({ level: 1 }).run() },
    { icon: Heading2, label: 'Heading 2', action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive('heading', { level: 2 }), disabled: !editor.can().chain().focus().toggleHeading({ level: 2 }).run() },
    { icon: Heading3, label: 'Heading 3', action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), active: editor.isActive('heading', { level: 3 }), disabled: !editor.can().chain().focus().toggleHeading({ level: 3 }).run() },
    { icon: Bold, label: 'Bold', action: () => editor.chain().focus().toggleBold().run(), active: editor.isActive('bold'), disabled: !editor.can().chain().focus().toggleBold().run() },
    { icon: Italic, label: 'Italic', action: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive('italic'), disabled: !editor.can().chain().focus().toggleItalic().run() },
    { icon: Underline, label: 'Underline', action: () => editor.chain().focus().toggleUnderline().run(), active: editor.isActive('underline'), disabled: !editor.can().chain().focus().toggleUnderline().run() },
  ] : []
  const alignmentControls: Control[] = editor ? [
    { icon: AlignLeft, label: 'Align left', action: () => editor.chain().focus().setTextAlign('left').run(), active: editor.isActive({ textAlign: 'left' }), disabled: !editor.can().chain().focus().setTextAlign('left').run() },
    { icon: AlignCenter, label: 'Align center', action: () => editor.chain().focus().setTextAlign('center').run(), active: editor.isActive({ textAlign: 'center' }), disabled: !editor.can().chain().focus().setTextAlign('center').run() },
    { icon: AlignRight, label: 'Align right', action: () => editor.chain().focus().setTextAlign('right').run(), active: editor.isActive({ textAlign: 'right' }), disabled: !editor.can().chain().focus().setTextAlign('right').run() },
    { icon: AlignJustify, label: 'Justify text', action: () => editor.chain().focus().setTextAlign('justify').run(), active: editor.isActive({ textAlign: 'justify' }), disabled: !editor.can().chain().focus().setTextAlign('justify').run() },
  ] : []
  const setLink = () => {
    if (!editor) return
    const existingUrl = editor.getAttributes('link').href as string | undefined
    const url = window.prompt('Enter a web address', existingUrl ?? 'https://')
    if (url === null) return
    if (!url.trim()) { editor.chain().focus().unsetLink().run(); return }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run()
  }

  return <div className="border-b border-[var(--border)] bg-[var(--paper)] px-3 py-2 sm:px-5"><div className="flex min-w-max items-center gap-1 overflow-x-auto pb-0.5" aria-label="Formatting toolbar"><button type="button" className={`toolbar-button inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm ${editor?.isActive('paragraph') ? 'bg-[var(--accent)] text-[var(--accent-ink)]' : 'text-[var(--muted)]'}`} disabled={!editor} onClick={() => editor?.chain().focus().setParagraph().run()} title="Paragraph"><Pilcrow size={16} />Paragraph<ChevronDown size={14} /></button>{separator}{controls.slice(0, 3).map(({ icon: Icon, label, action, active, disabled }) => <button type="button" key={label} className={buttonClass(active, disabled)} disabled={disabled} onClick={action} aria-label={label} title={label}><Icon size={17} /></button>)}{separator}{controls.slice(3).map(({ icon: Icon, label, action, active, disabled }) => <button type="button" key={label} className={buttonClass(active, disabled)} disabled={disabled} onClick={action} aria-label={label} title={label}><Icon size={17} /></button>)}{separator}<button type="button" className={buttonClass(Boolean(editor?.isActive('bulletList')), !editor || !editor.can().chain().focus().toggleBulletList().run())} disabled={!editor || !editor.can().chain().focus().toggleBulletList().run()} onClick={() => editor?.chain().focus().toggleBulletList().run()} aria-label="Bullet list" title="Bullet list"><List size={18} /></button><button type="button" className={buttonClass(Boolean(editor?.isActive('orderedList')), !editor || !editor.can().chain().focus().toggleOrderedList().run())} disabled={!editor || !editor.can().chain().focus().toggleOrderedList().run()} onClick={() => editor?.chain().focus().toggleOrderedList().run()} aria-label="Numbered list" title="Numbered list"><ListOrdered size={18} /></button>{separator}{alignmentControls.map(({ icon: Icon, label, action, active, disabled }) => <button type="button" key={label} className={buttonClass(active, disabled)} disabled={disabled} onClick={action} aria-label={label} title={label}><Icon size={17} /></button>)}{separator}<button type="button" className={buttonClass(Boolean(editor?.isActive('link')), !editor)} disabled={!editor} onClick={setLink} aria-label="Insert or edit link" title="Insert or edit link">{editor?.isActive('link') ? <Unlink size={17} /> : <Link size={17} />}</button></div></div>
}
