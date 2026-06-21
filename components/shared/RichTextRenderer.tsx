import type { ReactNode } from 'react'

import { getHeadingsFromLexical } from '@/lib/lexical-headings'

type LexicalNode = {
  type?: string
  tag?: string
  text?: string
  format?: number
  url?: string
  newTab?: boolean
  listType?: 'bullet' | 'number'
  fields?: { url?: string; newTab?: boolean; linkType?: string }
  children?: LexicalNode[]
}

type LexicalRoot = { root?: { children?: LexicalNode[] } }

// Bit flags from Lexical's TextNode format.
const FORMAT_BOLD = 1
const FORMAT_ITALIC = 1 << 1
const FORMAT_STRIKETHROUGH = 1 << 2
const FORMAT_UNDERLINE = 1 << 3
const FORMAT_CODE = 1 << 4

const renderText = (node: LexicalNode, key: number): ReactNode => {
  const text = node.text ?? ''
  const fmt = node.format ?? 0
  let el: ReactNode = text
  if (fmt & FORMAT_CODE) el = <code key={`c-${key}`}>{el}</code>
  if (fmt & FORMAT_UNDERLINE) el = <u key={`u-${key}`}>{el}</u>
  if (fmt & FORMAT_STRIKETHROUGH) el = <s key={`s-${key}`}>{el}</s>
  if (fmt & FORMAT_ITALIC) el = <em key={`i-${key}`}>{el}</em>
  if (fmt & FORMAT_BOLD) el = <strong key={`b-${key}`}>{el}</strong>
  return <span key={key}>{el}</span>
}

type RenderCtx = {
  /** Anchor ids to assign to h2/h3 nodes, in document order. */
  headingSlugs?: string[]
  /** Mutable cursor into headingSlugs. */
  headingCursor: { value: number }
}

const renderChildren = (
  children: LexicalNode[] | undefined,
  ctx: RenderCtx,
): ReactNode => (children ?? []).map((child, i) => renderNode(child, i, ctx))

const renderNode = (node: LexicalNode, key: number, ctx: RenderCtx): ReactNode => {
  switch (node.type) {
    case 'text':
      return renderText(node, key)
    case 'linebreak':
      return <br key={key} />
    case 'paragraph':
      return (
        <p key={key} className="my-3 leading-relaxed">
          {renderChildren(node.children, ctx)}
        </p>
      )
    case 'heading': {
      const tag = (node.tag as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6') || 'h2'
      const sizeClasses: Record<string, string> = {
        h1: 'text-3xl sm:text-4xl mt-8 mb-4 font-semibold',
        h2: 'text-2xl sm:text-3xl mt-7 mb-3 font-semibold scroll-mt-24',
        h3: 'text-xl sm:text-2xl mt-6 mb-3 font-semibold scroll-mt-24',
        h4: 'text-lg mt-5 mb-2 font-semibold',
        h5: 'text-base mt-4 mb-2 font-semibold',
        h6: 'text-sm mt-4 mb-2 font-semibold uppercase tracking-wide',
      }
      // Assign anchor id only to h2/h3 if caller provided slugs.
      let id: string | undefined
      if (
        (tag === 'h2' || tag === 'h3') &&
        ctx.headingSlugs &&
        ctx.headingCursor.value < ctx.headingSlugs.length
      ) {
        id = ctx.headingSlugs[ctx.headingCursor.value]
        ctx.headingCursor.value += 1
      }
      const Tag = tag
      return (
        <Tag key={key} id={id} className={sizeClasses[tag]}>
          {renderChildren(node.children, ctx)}
        </Tag>
      )
    }
    case 'list': {
      const Tag = node.listType === 'number' ? 'ol' : 'ul'
      const cls =
        node.listType === 'number'
          ? 'list-decimal pl-6 my-3 space-y-1'
          : 'list-disc pl-6 my-3 space-y-1'
      return (
        <Tag key={key} className={cls}>
          {renderChildren(node.children, ctx)}
        </Tag>
      )
    }
    case 'listitem':
      return <li key={key}>{renderChildren(node.children, ctx)}</li>
    case 'quote':
      return (
        <blockquote
          key={key}
          className="my-4 border-l-4 border-primary/30 pl-4 italic text-muted"
        >
          {renderChildren(node.children, ctx)}
        </blockquote>
      )
    case 'link': {
      const href = node.fields?.url ?? node.url ?? '#'
      const newTab = node.fields?.newTab ?? node.newTab
      return (
        <a
          key={key}
          href={href}
          className="underline underline-offset-2 hover:text-primary"
          {...(newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          {renderChildren(node.children, ctx)}
        </a>
      )
    }
    case 'horizontalrule':
      return <hr key={key} className="my-6 border-border" />
    default:
      return node.children ? (
        <span key={key}>{renderChildren(node.children, ctx)}</span>
      ) : null
  }
}

type Props = {
  content: unknown
  className?: string
  /**
   * When true, H2/H3 nodes get `id` attributes matching the slugs returned by
   * `getHeadingsFromLexical(content)`, so an anchored ToC can link into them.
   */
  withHeadingAnchors?: boolean
}

/**
 * Minimal Lexical → JSX renderer for the public site.
 * Tolerant of unknown node types — emits nothing rather than throwing.
 */
export function RichTextRenderer({
  content,
  className,
  withHeadingAnchors,
}: Props) {
  const root = (content as LexicalRoot | undefined)?.root
  if (!root?.children?.length) return null
  const headingSlugs = withHeadingAnchors
    ? getHeadingsFromLexical(content).map((h) => h.slug)
    : undefined
  const ctx: RenderCtx = { headingSlugs, headingCursor: { value: 0 } }
  return (
    <div className={`prose-like text-foreground ${className ?? ''}`}>
      {root.children.map((child, i) => renderNode(child, i, ctx))}
    </div>
  )
}
