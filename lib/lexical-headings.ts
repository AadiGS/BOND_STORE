/**
 * Walk a Lexical editor state JSON and extract H2 / H3 headings, returning
 * the data needed to build an anchored table of contents.
 *
 * Each returned heading has a unique slugified id; if the same heading text
 * appears twice, a "-2", "-3" suffix is appended so anchors remain unique.
 */

import { slugify } from './slugify'

export type LexicalHeading = {
  level: 2 | 3
  text: string
  slug: string
}

type LexicalNode = {
  type?: string
  tag?: string
  text?: string
  children?: LexicalNode[]
}

const extractText = (node: LexicalNode): string => {
  if (typeof node.text === 'string') return node.text
  if (!Array.isArray(node.children)) return ''
  return node.children.map(extractText).join('')
}

export const getHeadingsFromLexical = (content: unknown): LexicalHeading[] => {
  if (!content || typeof content !== 'object') return []
  const root = (content as { root?: { children?: LexicalNode[] } }).root
  if (!root?.children) return []

  const headings: LexicalHeading[] = []
  const slugCounts = new Map<string, number>()

  const walk = (node: LexicalNode) => {
    if (node.type === 'heading' && (node.tag === 'h2' || node.tag === 'h3')) {
      const text = extractText(node).trim()
      if (text) {
        const base = slugify(text) || 'section'
        const count = (slugCounts.get(base) ?? 0) + 1
        slugCounts.set(base, count)
        const slug = count === 1 ? base : `${base}-${count}`
        headings.push({
          level: node.tag === 'h2' ? 2 : 3,
          text,
          slug,
        })
      }
    }
    if (Array.isArray(node.children)) node.children.forEach(walk)
  }
  root.children.forEach(walk)
  return headings
}
