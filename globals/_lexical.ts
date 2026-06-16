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
