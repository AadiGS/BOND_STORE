type LexicalRoot = {
  root: {
    type: 'root'
    format: ''
    indent: 0
    version: 1
    direction: 'ltr'
    children: Array<{
      type: 'paragraph'
      format: ''
      indent: 0
      version: 1
      direction: 'ltr'
      children: Array<{
        type: 'text'
        text: string
        format: 0
        style: ''
        mode: 'normal'
        detail: 0
        version: 1
      }>
    }>
  }
}

const makeParagraph = (text: string) => ({
  type: 'paragraph' as const,
  format: '' as const,
  indent: 0 as const,
  version: 1 as const,
  direction: 'ltr' as const,
  children: [
    {
      type: 'text' as const,
      text,
      format: 0 as const,
      style: '' as const,
      mode: 'normal' as const,
      detail: 0 as const,
      version: 1 as const,
    },
  ],
})

export const lexicalParagraph = (text: string): LexicalRoot => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    children: [makeParagraph(text)],
  },
})

export const lexicalParagraphs = (texts: string[]): LexicalRoot => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    children: texts.map(makeParagraph),
  },
})

/**
 * Lexical doc supporting mixed h2 / h3 / paragraph nodes. Use for legal
 * pages and any other long-form content where the auto-extracted ToC
 * needs to pick up section anchors.
 *
 * Heading nodes carry `tag: 'h2' | 'h3'` so the Phase 10 RichTextRenderer
 * and `getHeadingsFromLexical()` extractor both recognise them.
 */
export type LegalNode =
  | { type: 'h2'; text: string }
  | { type: 'h3'; text: string }
  | { type: 'p'; text: string }

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const makeHeading = (tag: 'h2' | 'h3', text: string): any => ({
  type: 'heading',
  tag,
  format: '',
  indent: 0,
  version: 1,
  direction: 'ltr',
  children: [
    {
      type: 'text',
      text,
      format: 0,
      style: '',
      mode: 'normal',
      detail: 0,
      version: 1,
    },
  ],
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const lexicalDoc = (nodes: LegalNode[]): any => ({
  root: {
    type: 'root',
    format: '',
    indent: 0,
    version: 1,
    direction: 'ltr',
    children: nodes.map((n) =>
      n.type === 'p' ? makeParagraph(n.text) : makeHeading(n.type, n.text),
    ),
  },
})
