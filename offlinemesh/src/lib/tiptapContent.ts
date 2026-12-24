import type { JSONContent } from '@tiptap/core'

export function emptyDocumentContent(): JSONContent { return { type: 'doc', content: [{ type: 'paragraph' }] } }

export function documentPreview(content: JSONContent): string { return collectText(content).replace(/\s+/g, ' ').trim() || 'Empty document' }

function collectText(node: JSONContent): string { return `${node.text ?? ''} ${node.content?.map(collectText).join(' ') ?? ''}` }

export function legacyHtmlToTipTapJson(html: string): JSONContent {
  const parsed = new DOMParser().parseFromString(html, 'text/html')
  const blocks = Array.from(parsed.body.childNodes).flatMap(convertBlock)
  return { type: 'doc', content: blocks.length ? blocks : emptyDocumentContent().content }
}

function convertBlock(node: Node): JSONContent[] {
  if (node.nodeType === Node.TEXT_NODE) { const text = node.textContent?.trim() ?? ''; return text ? [{ type: 'paragraph', content: [{ type: 'text', text }] }] : [] }
  if (!(node instanceof Element)) return []
  const tag = node.tagName.toLowerCase()
  if (tag === 'p') return [{ type: 'paragraph', content: convertInlineChildren(node) }]
  if (tag === 'h1' || tag === 'h2' || tag === 'h3') return [{ type: 'heading', attrs: { level: Number(tag.slice(1)) }, content: convertInlineChildren(node) }]
  if (tag === 'ul' || tag === 'ol') return [{ type: tag === 'ul' ? 'bulletList' : 'orderedList', content: Array.from(node.children).filter((child) => child.tagName.toLowerCase() === 'li').map(convertListItem) }]
  if (tag === 'div') return Array.from(node.childNodes).flatMap(convertBlock)
  return [{ type: 'paragraph', content: convertInlineChildren(node) }]
}

function convertListItem(element: Element): JSONContent {
  const inlineNodes: JSONContent[] = []
  const nestedLists: JSONContent[] = []
  for (const node of Array.from(element.childNodes)) {
    if (node instanceof Element && (node.tagName.toLowerCase() === 'ul' || node.tagName.toLowerCase() === 'ol')) nestedLists.push(...convertBlock(node))
    else inlineNodes.push(...convertInlineNode(node, []))
  }
  return { type: 'listItem', content: [{ type: 'paragraph', content: inlineNodes }, ...nestedLists] }
}

function convertInlineChildren(element: Element): JSONContent[] { return Array.from(element.childNodes).flatMap((node) => convertInlineNode(node, [])) }

function convertInlineNode(node: Node, marks: JSONContent['marks']): JSONContent[] {
  if (node.nodeType === Node.TEXT_NODE) { const text = node.textContent ?? ''; return text ? [{ type: 'text', text, marks }] : [] }
  if (!(node instanceof Element)) return []
  const tag = node.tagName.toLowerCase()
  if (tag === 'br') return [{ type: 'hardBreak' }]
  const nextMarks = [...(marks ?? [])]
  if (tag === 'strong' || tag === 'b') nextMarks.push({ type: 'bold' })
  if (tag === 'em' || tag === 'i') nextMarks.push({ type: 'italic' })
  if (tag === 'u') nextMarks.push({ type: 'underline' })
  if (tag === 'a') nextMarks.push({ type: 'link', attrs: { href: node.getAttribute('href') ?? '', target: null, rel: null, class: null } })
  return Array.from(node.childNodes).flatMap((child) => convertInlineNode(child, nextMarks))
}
